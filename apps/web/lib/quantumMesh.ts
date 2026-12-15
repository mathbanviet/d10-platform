import {
  casExpand,
  casFactor,
  casPolyDivide,
  type CasToolOutput,
} from "../app/calculator/casAlgebraEngine";

// ============================================================================
// MMP 2.0 KNOWLEDGE MESH & GENERATIVE UI TYPES (DATA-FIRST + OOP)
// ============================================================================

export type GenerativeBlock =
  | CasVerifyBlock
  | Huy990GuideBlock
  | InteractiveQuizBlock
  | CourseCardBlock;

export interface CasVerifyBlock {
  type: "cas_verify";
  title: string;
  operation: "factor" | "expand" | "divide" | "solve";
  inputExpression: string;
  verifiedText: string;
  verifiedLatex: string;
  rootsSummary?: string;
  note: string;
  calculatorHref: string;
}

export interface Huy990GuideBlock {
  type: "huy990_guide";
  nodeId: string;
  title: string;
  modeName: string;
  keys: string[];
  tip: string;
  calculatorHref: string;
}

export interface InteractiveQuizBlock {
  type: "interactive_quiz";
  nodeId: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  followUpPrompt: string;
}

export interface CourseCardBlock {
  type: "course_card";
  nodeId: string;
  title: string;
  badge: string;
  targetAudience: string;
  priceLabel: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
}

export interface QuantumNodePublicJson {
  id: string;
  kind: "topic" | "course";
  subject: string;
  grades: string[];
  title: string;
  summary: string;
  keywords: string[];
  updatedAt: string;
  extra: Record<string, unknown>;
}

export interface MeshResolutionResult {
  matchedNodes: BaseQuantumNode[];
  matchedNodeIds: string[];
  microPromptAddon: string;
  generativeBlocks: GenerativeBlock[];
  casVerification: CasVerifyBlock | null;
}

// ============================================================================
// HELPERS
// ============================================================================

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMathExpr(raw: string): string {
  return raw
    .replace(/[−–—]/g, "-")
    .replace(/[×·•]/g, "*")
    .replace(/÷/g, "/")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁴/g, "^4")
    .replace(/⁵/g, "^5")
    .replace(/X/g, "x")
    .replace(/\s+/g, " ")
    .trim();
}

// ============================================================================
// BASE QUANTUM NODE (OOP INHERITANCE — MMP 2.0)
// ============================================================================

export interface BaseQuantumNodeConfig {
  id: string;
  kind: "topic" | "course";
  subject: string;
  grades: string[];
  title: string;
  summary: string;
  keywords: string[];
  updatedAt?: string;
}

export abstract class BaseQuantumNode {
  public readonly id: string;
  public readonly kind: "topic" | "course";
  public readonly subject: string;
  public readonly grades: string[];
  public readonly title: string;
  public readonly summary: string;
  public readonly keywords: string[];
  public readonly updatedAt: string;

  constructor(config: BaseQuantumNodeConfig) {
    this.id = config.id;
    this.kind = config.kind;
    this.subject = config.subject;
    this.grades = config.grades;
    this.title = config.title;
    this.summary = config.summary;
    this.keywords = config.keywords;
    this.updatedAt = config.updatedAt ?? "2026-12-15";
  }

  public scoreMatch(queryNorm: string, subject: string, grade: string): number {
    let score = 0;
    const subjNorm = normalizeText(subject);
    const nodeSubjNorm = normalizeText(this.subject);
    if (subjNorm && nodeSubjNorm === subjNorm) {
      score += 1;
    }

    const gradeNum = grade.replace(/\D+/g, "");
    if (
      gradeNum &&
      (this.grades.includes(gradeNum) || this.grades.includes("all"))
    ) {
      score += 0.5;
    }

    let keywordHits = 0;
    for (const kw of this.keywords) {
      const kwNorm = normalizeText(kw);
      if (kwNorm.length >= 2 && queryNorm.includes(kwNorm)) {
        keywordHits += kwNorm.includes(" ") ? 2.5 : 1.5;
      }
    }

    if (keywordHits === 0) return 0;
    return score + keywordHits;
  }

  public abstract toMicroPrompt(): string;
  public abstract toGenerativeBlocks(): GenerativeBlock[];
  public abstract toJsonLd(): Record<string, unknown>;
  public abstract toPublicJson(): QuantumNodePublicJson;
}

// ============================================================================
// SUBCLASS 1: SUBJECT TOPIC NODE (KNTT KNOWLEDGE + HUY-990 + INTERACTIVE QUIZ)
// ============================================================================

export interface SubjectTopicNodeConfig extends Omit<BaseQuantumNodeConfig, "kind"> {
  formulaHints: string[];
  pitfalls: string[];
  huy990Guide?: Omit<Huy990GuideBlock, "type" | "nodeId">;
  quiz?: Omit<InteractiveQuizBlock, "type" | "nodeId">;
}

export class SubjectTopicNode extends BaseQuantumNode {
  public readonly formulaHints: string[];
  public readonly pitfalls: string[];
  public readonly huy990Guide?: Omit<Huy990GuideBlock, "type" | "nodeId">;
  public readonly quiz?: Omit<InteractiveQuizBlock, "type" | "nodeId">;

  constructor(config: SubjectTopicNodeConfig) {
    super({ ...config, kind: "topic" });
    this.formulaHints = config.formulaHints;
    this.pitfalls = config.pitfalls;
    this.huy990Guide = config.huy990Guide;
    this.quiz = config.quiz;
  }

  public override toMicroPrompt(): string {
    const lines: string[] = [
      `[NÚT TRI THỨC ${this.id} — ${this.title}]`,
      `• Trọng tâm: ${this.summary}`,
    ];
    if (this.formulaHints.length > 0) {
      lines.push(`• Công thức/Quy tắc chuẩn: ${this.formulaHints.join(" | ")}`);
    }
    if (this.pitfalls.length > 0) {
      lines.push(`• Lưu ý lỗi hay gặp để nhắc học sinh: ${this.pitfalls.join("; ")}`);
    }
    return lines.join("\n");
  }

  public override toGenerativeBlocks(): GenerativeBlock[] {
    const blocks: GenerativeBlock[] = [];
    if (this.huy990Guide) {
      blocks.push({
        type: "huy990_guide",
        nodeId: this.id,
        ...this.huy990Guide,
      });
    }
    if (this.quiz) {
      blocks.push({
        type: "interactive_quiz",
        nodeId: this.id,
        ...this.quiz,
      });
    }
    return blocks;
  }

  public override toJsonLd(): Record<string, unknown> {
    return {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      identifier: this.id,
      name: this.title,
      description: this.summary,
      inLanguage: "vi-VN",
      educationalLevel: this.grades.map((g) => `Lớp ${g}`),
      about: this.subject,
      keywords: this.keywords.join(", "),
      dateModified: this.updatedAt,
      provider: {
        "@type": "EducationalOrganization",
        name: "Điểm 10+ Online",
      },
    };
  }

  public override toPublicJson(): QuantumNodePublicJson {
    return {
      id: this.id,
      kind: this.kind,
      subject: this.subject,
      grades: this.grades,
      title: this.title,
      summary: this.summary,
      keywords: this.keywords,
      updatedAt: this.updatedAt,
      extra: {
        formulaHints: this.formulaHints,
        pitfalls: this.pitfalls,
        hasHuy990Guide: Boolean(this.huy990Guide),
        hasQuiz: Boolean(this.quiz),
      },
    };
  }
}

// ============================================================================
// SUBCLASS 2: COURSE CATALOG NODE (AGENT-READY GROUND TRUTH — ZERO HALLUCINATION)
// ============================================================================

export interface CourseCatalogNodeConfig extends Omit<BaseQuantumNodeConfig, "kind"> {
  badge: string;
  targetAudience: string;
  priceLabel: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
}

export class CourseCatalogNode extends BaseQuantumNode {
  public readonly badge: string;
  public readonly targetAudience: string;
  public readonly priceLabel: string;
  public readonly highlights: string[];
  public readonly ctaLabel: string;
  public readonly ctaHref: string;

  constructor(config: CourseCatalogNodeConfig) {
    super({ ...config, kind: "course" });
    this.badge = config.badge;
    this.targetAudience = config.targetAudience;
    this.priceLabel = config.priceLabel;
    this.highlights = config.highlights;
    this.ctaLabel = config.ctaLabel;
    this.ctaHref = config.ctaHref;
  }

  public override toMicroPrompt(): string {
    return [
      `[DỮ LIỆU GỐC KHÓA HỌC ${this.id} — KHÔNG ĐƯỢC BỊA GIÁ/THÔNG TIN]`,
      `• Tên: ${this.title} (${this.badge})`,
      `• Đối tượng: ${this.targetAudience} | Học phí chuẩn: ${this.priceLabel}`,
      `• Điểm nổi bật: ${this.highlights.join("; ")}`,
      `• Link chính thức: ${this.ctaHref}`,
    ].join("\n");
  }

  public override toGenerativeBlocks(): GenerativeBlock[] {
    return [
      {
        type: "course_card",
        nodeId: this.id,
        title: this.title,
        badge: this.badge,
        targetAudience: this.targetAudience,
        priceLabel: this.priceLabel,
        highlights: this.highlights,
        ctaLabel: this.ctaLabel,
        ctaHref: this.ctaHref,
      },
    ];
  }

  public override toJsonLd(): Record<string, unknown> {
    return {
      "@context": "https://schema.org",
      "@type": "Course",
      identifier: this.id,
      name: this.title,
      description: this.summary,
      inLanguage: "vi-VN",
      audience: {
        "@type": "EducationalAudience",
        educationalRole: this.targetAudience,
      },
      provider: {
        "@type": "EducationalOrganization",
        name: "Điểm 10+ Online",
      },
      url: this.ctaHref,
      dateModified: this.updatedAt,
    };
  }

  public override toPublicJson(): QuantumNodePublicJson {
    return {
      id: this.id,
      kind: this.kind,
      subject: this.subject,
      grades: this.grades,
      title: this.title,
      summary: this.summary,
      keywords: this.keywords,
      updatedAt: this.updatedAt,
      extra: {
        badge: this.badge,
        targetAudience: this.targetAudience,
        priceLabel: this.priceLabel,
        highlights: this.highlights,
        ctaHref: this.ctaHref,
      },
    };
  }
}

// ============================================================================
// QUANTUM KNOWLEDGE MESH REGISTRY (INDEPENDENT STRUCTURED NODES)
// ============================================================================

export const QUANTUM_MESH_NODES: readonly BaseQuantumNode[] = [
  new SubjectTopicNode({
    id: "math-08-poly-factor",
    subject: "Toán học",
    grades: ["8", "9", "10"],
    title: "Phân tích đa thức thành nhân tử & Hằng đẳng thức đáng nhớ",
    summary:
      "Nhận diện nhân tử chung, 7 hằng đẳng thức đáng nhớ, nhóm hạng tử và tách hạng tử bậc hai (KNTT Toán 8).",
    keywords: [
      "phan tich da thuc",
      "nhan tu",
      "hang dang thuc",
      "khai trien",
      "chia da thuc",
      "rut gon bieu thuc",
    ],
    formulaHints: [
      "(a ± b)^2 = a^2 ± 2ab + b^2",
      "a^2 - b^2 = (a - b)(a + b)",
      "a^3 ± b^3 = (a ± b)(a^2 ∓ ab + b^2)",
    ],
    pitfalls: [
      "Quên đặt nhân tử chung trước khi áp dụng hằng đẳng thức",
      "Sai dấu khi phá ngoặc có dấu trừ phía trước",
    ],
    huy990Guide: {
      title: "Kiểm tra phân tích / khai triển trên huy-990 PRO",
      modeName: "CAS Đại số (Expand / Factor)",
      keys: ["MODE", "CAS", "FACTOR / EXPAND", "Nhập đa thức", "="],
      tip: "Nhập thẳng đa thức theo biến x; máy tính CAS sẽ trả kết quả rút gọn chính xác không làm tròn.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Phân tích đa thức x² - 5x + 6 thành nhân tử ta được:",
      options: [
        "(x - 2)(x - 3)",
        "(x + 2)(x + 3)",
        "(x - 1)(x - 6)",
        "(x + 1)(x - 6)",
      ],
      correctIndex: 0,
      explanation:
        "Tách -5x = -2x - 3x, nhóm (x² - 2x) - (3x - 6) = x(x - 2) - 3(x - 2) = (x - 2)(x - 3).",
      followUpPrompt:
        "Cho mình thêm 2 bài tập phân tích đa thức thành nhân tử mức vận dụng (Toán 8 KNTT) kèm gợi ý từng bước.",
    },
  }),

  new SubjectTopicNode({
    id: "math-09-quadratic-viete",
    subject: "Toán học",
    grades: ["9", "10", "11", "12"],
    title: "Phương trình bậc hai một ẩn & Hệ thức Viète",
    summary:
      "Giải ax² + bx + c = 0 (a ≠ 0) bằng biệt thức Δ = b² - 4ac hoặc Δ', kết hợp định lí Viète tìm tham số m.",
    keywords: [
      "phuong trinh bac hai",
      "phuong trinh bac 2",
      "viete",
      "vi-et",
      "viet",
      "biet thuc delta",
      "giai phuong trinh",
      "nghiem kep",
    ],
    formulaHints: [
      "Δ = b² - 4ac; khi Δ > 0: x₁,₂ = (-b ± √Δ) / (2a)",
      "Viète: S = x₁ + x₂ = -b/a; P = x₁·x₂ = c/a",
      "Điều kiện 2 nghiệm phân biệt: a ≠ 0 và Δ > 0",
    ],
    pitfalls: [
      "Quên điều kiện a ≠ 0 khi tham số m đứng trước x²",
      "Quên kiểm tra điều kiện Δ ≥ 0 trước khi áp dụng hệ thức Viète",
    ],
    huy990Guide: {
      title: "Giải nhanh phương trình bậc 2 trên huy-990 PRO",
      modeName: "EQN → Phương trình đa thức bậc 2",
      keys: ["MODE", "EQN", "Bậc 2 (ax²+bx+c=0)", "Nhập a, b, c", "="],
      tip: "Bấm dấu = liên tiếp để xem x₁, x₂ và tọa độ đỉnh parabol cực trị (GTNN/GTLN).",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Với phương trình 2x² - 5x + 2 = 0, tổng hai nghiệm x₁ + x₂ theo định lí Viète bằng:",
      options: ["5/2", "-5/2", "1", "2"],
      correctIndex: 0,
      explanation:
        "Δ = (-5)² - 4·2·2 = 9 > 0 nên có 2 nghiệm phân biệt. Theo Viète: x₁ + x₂ = -b/a = 5/2.",
      followUpPrompt:
        "Cho mình 1 bài toán tìm tham số m dùng hệ thức Viète (thi vào lớp 10) và hướng dẫn trình bày chuẩn.",
    },
  }),

  new SubjectTopicNode({
    id: "math-12-calculus-extremum",
    subject: "Toán học",
    grades: ["11", "12"],
    title: "Đạo hàm, Đơn điệu, Cực trị & Tiệm cận hàm số (KNTT Toán 12)",
    summary:
      "Khảo sát sự biến thiên và vẽ đồ thị hàm số: tìm TXĐ, tính y', xét dấu y', lập bảng biến thiên, tìm tiệm cận đứng/ngang/xiên.",
    keywords: [
      "dao ham",
      "cuc tri",
      "cuc dai",
      "cuc tieu",
      "dong bien",
      "nghich bien",
      "tiem can",
      "khao sat ham so",
      "bang bien thien",
      "tich phan",
      "nguyen ham",
    ],
    formulaHints: [
      "(x^n)' = n·x^(n-1); (u/v)' = (u'v - uv') / v²",
      "Hàm phân thức (ax²+bx+c)/(dx+e) có tiệm cận xiên khi bậc tử = bậc mẫu + 1",
    ],
    pitfalls: [
      "Kết luận đồng biến trên ℝ \\ {x₀} bằng dấu hợp ∪ thay vì từ 'và'",
      "Quên loại điểm làm mẫu bằng 0 khỏi tập xác định trước khi kết luận cực trị",
    ],
    huy990Guide: {
      title: "Kiểm tra đạo hàm & vẽ đồ thị 2D trên huy-990 PRO",
      modeName: "TABLE / Đồ thị 2D & Đạo hàm d/dx",
      keys: ["MODE", "GRAPH 2D", "Nhập f(x)", "SHIFT", "d/dx", "Xác định cực trị"],
      tip: "Dùng chế độ TABLE hoặc GRAPH 2D để quan sát ngay khoảng đồng biến, nghịch biến và tiệm cận.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Hàm số y = x³ - 3x + 2 đạt cực đại tại điểm nào?",
      options: ["x = -1", "x = 1", "x = 0", "x = 2"],
      correctIndex: 0,
      explanation:
        "y' = 3x² - 3 = 0 ⇔ x = ±1. Đạo hàm đổi dấu từ (+) sang (-) khi qua x = -1 nên hàm đạt cực đại tại x = -1.",
      followUpPrompt:
        "Hãy ra 1 bài toán tìm tiệm cận xiên và cực trị hàm phân thức bậc 2 trên bậc 1 (Toán 12 KNTT) kèm lời giải chi tiết.",
    },
  }),

  new SubjectTopicNode({
    id: "math-10-12-geometry-oxyz",
    subject: "Toán học",
    grades: ["9", "10", "11", "12"],
    title: "Hình học tọa độ Oxy / Oxyz & Đường tròn – Mặt cầu",
    summary:
      "Tính tọa độ vectơ, tích vô hướng, tích có hướng, phương trình đường thẳng, mặt phẳng và khoảng cách trong mặt phẳng Oxy / không gian Oxyz.",
    keywords: [
      "oxyz",
      "oxy",
      "vecto",
      "vector",
      "tich co huong",
      "tich vo huong",
      "mat phang",
      "mat cau",
      "duong tron",
      "hinh hoc khong gian",
    ],
    formulaHints: [
      "Khoảng cách d(M, (P)) = |Ax₀ + By₀ + Cz₀ + D| / √(A² + B² + C²)",
      "Phương trình mặt cầu tâm I(a;b;c) bán kính R: (x-a)² + (y-b)² + (z-c)² = R²",
    ],
    pitfalls: [
      "Nhầm vectơ pháp tuyến n⃗ với vectơ chỉ phương u⃗",
      "Quên dấu giá trị tuyệt đối trong công thức khoảng cách",
    ],
    huy990Guide: {
      title: "Tính nhanh Oxyz & Vectơ 3D trên huy-990 PRO",
      modeName: "VECTOR / OXYZ 3D",
      keys: ["MODE", "OXYZ / VECTOR", "Nhập tọa độ A, B, C", "Chọn tích có hướng / khoảng cách"],
      tip: "huy-990 PRO có sẵn chế độ Oxyz giúp kiểm tra mặt phẳng qua 3 điểm và khoảng cách cực nhanh.",
      calculatorHref: "/calculator",
    },
  }),

  new SubjectTopicNode({
    id: "cs-10-12-python-sql",
    subject: "Tin học",
    grades: ["10", "11", "12"],
    title: "Thuật toán Python, Cơ sở dữ liệu SQL & Mạng máy tính (KNTT)",
    summary:
      "Tư duy lập trình Python (hàm, danh sách, đệ quy, tìm kiếm/sắp xếp), truy vấn SQL (SELECT–JOIN–GROUP BY) và HTML/CSS cơ bản.",
    keywords: [
      "python",
      "thuat toan",
      "sql",
      "co so du lieu",
      "html",
      "css",
      "mang may tinh",
      "sap xep",
      "tim kiem nhi phan",
      "tin hoc",
    ],
    formulaHints: [
      "Tìm kiếm nhị phân yêu cầu mảng đã sắp xếp, độ phức tạp O(log n)",
      "SQL: SELECT ... FROM ... WHERE ... GROUP BY ... ORDER BY ...",
    ],
    pitfalls: [
      "Lệch chỉ số mảng trong Python (bắt đầu từ 0 đến len(a) - 1)",
      "Nhầm điều kiện lọc trước nhóm (WHERE) với sau nhóm (HAVING) trong SQL",
    ],
    quiz: {
      question:
        "Độ phức tạp thời gian trường hợp xấu nhất của thuật toán tìm kiếm nhị phân trên mảng đã sắp xếp gồm n phần tử là:",
      options: ["O(log n)", "O(n)", "O(n²)", "O(1)"],
      correctIndex: 0,
      explanation:
        "Mỗi bước so sánh loại bỏ một nửa không gian tìm kiếm nên số bước tối đa tỉ lệ với log₂(n).",
      followUpPrompt:
        "Viết giúp mình ví dụ hàm tìm kiếm nhị phân bằng Python có giải thích từng dòng cho học sinh lớp 10–11.",
    },
  }),

  new SubjectTopicNode({
    id: "chem-08-12-iupac-stoich",
    subject: "Hóa học",
    grades: ["8", "9", "10", "11", "12"],
    title: "Danh pháp IUPAC, Bảo toàn mol & Hóa học chương trình 2018",
    summary:
      "Gọi tên hợp chất vô cơ/hữu cơ chuẩn IUPAC tiếng Anh theo GDPT 2018 (Sodium, Iron(III) oxide, Ethanol...), bảo toàn khối lượng và bảo toàn electron.",
    keywords: [
      "iupac",
      "can bang phuong trinh",
      "bao toan electron",
      "so mol",
      "nong do mol",
      "este",
      "ester",
      "axit",
      "acid",
      "hoa hoc",
    ],
    formulaHints: [
      "n = m / M = V(đkc, 25°C, 1 bar) / 24.79",
      "Bảo toàn electron: ∑ n_e(nhường) = ∑ n_e(nhận)",
    ],
    pitfalls: [
      "Vẫn dùng 22.4 L/mol thay vì 24.79 L/mol cho điều kiện chuẩn (25°C, 1 bar) của GDPT 2018",
      "Gọi sai tên nguyên tố theo danh pháp cũ thay vì chuẩn IUPAC mới",
    ],
    huy990Guide: {
      title: "Tra nguyên tử khối & tính mol nhanh trên huy-990 PRO",
      modeName: "Hóa học (Bảng tuần hoàn & Mol)",
      keys: ["MODE", "HÓA HỌC", "Chọn công thức / Bảng tuần hoàn", "Tính M & số mol"],
      tip: "Lưu ý chương trình mới dùng thể tích mol khí ở điều kiện chuẩn là 24,79 lít/mol.",
      calculatorHref: "/calculator",
    },
  }),

  new SubjectTopicNode({
    id: "phys-09-12-ohm-kinematics",
    subject: "Vật lí",
    grades: ["9", "10", "11", "12"],
    title: "Định luật Ôm, Động học, Dao động điều hòa & Vật lí nhiệt",
    summary:
      "Phân tích mạch điện (I = U/R), chuyển động biến đổi đều, dao động điều hòa x = A·cos(ωt + φ) và quy đổi đơn vị chuẩn SI.",
    keywords: [
      "dinh luat om",
      "dinh luat ohm",
      "dao dong dieu hoa",
      "van toc",
      "gia toc",
      "dien tro",
      "cong suat dien",
      "vat li",
      "nhiet luong",
    ],
    formulaHints: [
      "I = U / R; P = U·I = I²R = U²/R",
      "Dao động điều hòa: x = A·cos(ωt + φ), v_max = ωA, a_max = ω²A",
    ],
    pitfalls: [
      "Quên đổi đơn vị về chuẩn SI (cm → m, phút → giây, kW → W, °C → K)",
      "Nhầm công thức điện trở tương đương nối tiếp và song song",
    ],
    huy990Guide: {
      title: "Giải nhanh công thức Vật lí & Hằng số SI trên huy-990 PRO",
      modeName: "Vật lí & Hằng số khoa học",
      keys: ["MODE", "VẬT LÍ", "Chọn hằng số / Đổi đơn vị SI", "Tính toán"],
      tip: "Luôn đổi toàn bộ đại lượng sang hệ SI trước khi bấm máy để tránh sai bậc 10.",
      calculatorHref: "/calculator",
    },
  }),

  new CourseCatalogNode({
    id: "course-d10-toan-kntt",
    subject: "Toán học",
    grades: ["6", "7", "8", "9", "10", "11", "12"],
    title: "Lộ trình Toán KNTT Điểm 10+ (Lớp 6–12 & Ôn thi vào 10 / THPT)",
    summary:
      "Lộ trình học Toán bám sát SGK Kết Nối Tri Thức từ lớp 6 đến lớp 12, kết hợp lớp Live, phòng luyện đề, máy tính huy-990 PRO và Gia sư AI iChat.",
    badge: "Bán chạy · KNTT",
    targetAudience: "Học sinh lớp 6–12 cần chắc gốc, bứt phá 9–10 điểm",
    priceLabel: "Học thử miễn phí · Liên hệ nhận lộ trình theo lớp",
    highlights: [
      "Hệ thống bài giảng bám sát SGK Kết Nối Tri Thức + ngân hàng đề tự luyện",
      "Tích hợp máy tính huy-990 PRO và Gia sư AI iChat hỗ trợ 24/7",
      "Lớp Live tương tác trực tiếp với giáo viên Điểm 10+",
    ],
    ctaLabel: "Xem danh sách khóa học",
    ctaHref: "/courses",
    keywords: [
      "khoa hoc",
      "hoc phi",
      "lo trinh hoc",
      "dang ky hoc",
      "on thi vao 10",
      "on thi thpt",
      "diem 10",
      "gia su",
      "lop live",
    ],
  }),

  new CourseCatalogNode({
    id: "course-d10-practice-tools",
    subject: "Tất cả",
    grades: ["all"],
    title: "Phòng luyện đề & Hệ sinh thái học tập Schooli OS / huy-990 PRO",
    summary:
      "Bộ công cụ học tập trực tuyến của Điểm 10+ gồm Phòng luyện đề, máy tính khoa học huy-990 PRO và siêu ứng dụng học tập Schooli OS.",
    badge: "Miễn phí trải nghiệm",
    targetAudience: "Học sinh THCS & THPT trên toàn quốc",
    priceLabel: "Miễn phí công cụ cơ bản trên web",
    highlights: [
      "Phòng luyện đề tự động chấm điểm & theo dõi chuỗi ngày học Daily Streak",
      "Máy tính khoa học huy-990 PRO (24+ chế độ Toán–Lý–Hóa–Sinh, CAS, đồ thị 2D/3D)",
      "Schooli OS: siêu ứng dụng học tập & giải trí lành mạnh ngay trên trình duyệt",
    ],
    ctaLabel: "Vào Phòng luyện ngay",
    ctaHref: "/practice",
    keywords: [
      "phong luyen",
      "luyen de",
      "thi thu",
      "may tinh",
      "huy-990",
      "schooli os",
      "ung dung hoc tap",
    ],
  }),
];

// ============================================================================
// DETERMINISTIC CAS VERIFIER (CONSTRUCTIVE INTERFERENCE — REUSES huy-990 PRO)
// ============================================================================

function formatRational(num: number, den: number): string {
  if (den === 0) return "NaN";
  if (num === 0) return "0";
  const sign = (num < 0) !== (den < 0) ? "-" : "";
  let a = Math.abs(Math.round(num));
  let b = Math.abs(Math.round(den));
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
  const g = gcd(a, b);
  a /= g;
  b /= g;
  return b === 1 ? `${sign}${a}` : `${sign}${a}/${b}`;
}

function parseQuadraticCoeffs(expandedText: string): {
  a: number;
  b: number;
  c: number;
} | null {
  const s = expandedText.replace(/\s+/g, "");
  if (!/^[+-]?[0-9x^.*/+-]+$/.test(s)) return null;
  if (/x\^[3-9]|x\^\d{2,}|\//.test(s)) return null;
  if (!s.includes("x")) return null;

  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms) return null;

  let a = 0;
  let b = 0;
  let c = 0;

  for (const term of terms) {
    if (term.includes("x^2")) {
      const coeffStr = term.replace("x^2", "").replace("*", "");
      if (coeffStr === "" || coeffStr === "+") a += 1;
      else if (coeffStr === "-") a -= 1;
      else {
        const v = Number(coeffStr);
        if (!Number.isFinite(v)) return null;
        a += v;
      }
    } else if (term.includes("x")) {
      const coeffStr = term.replace("x", "").replace("*", "");
      if (coeffStr === "" || coeffStr === "+") b += 1;
      else if (coeffStr === "-") b -= 1;
      else {
        const v = Number(coeffStr);
        if (!Number.isFinite(v)) return null;
        b += v;
      }
    } else {
      const v = Number(term);
      if (!Number.isFinite(v)) return null;
      c += v;
    }
  }

  return { a, b, c };
}

function solveLowDegreeFromExpanded(expandedText: string): string | undefined {
  const coeffs = parseQuadraticCoeffs(expandedText);
  if (!coeffs) return undefined;
  const { a, b, c } = coeffs;

  if (a === 0 && b !== 0) {
    return `Phương trình bậc nhất: x = ${formatRational(-c, b)}`;
  }
  if (a === 0) return undefined;

  const delta = b * b - 4 * a * c;
  if (delta < 0) {
    return `Δ = ${delta} < 0 ⇒ Phương trình vô nghiệm thực`;
  }
  if (delta === 0) {
    return `Δ = 0 ⇒ Nghiệm kép x₁ = x₂ = ${formatRational(-b, 2 * a)}`;
  }

  const sqrtDelta = Math.sqrt(delta);
  if (Number.isInteger(sqrtDelta)) {
    const x1 = formatRational(-b - sqrtDelta, 2 * a);
    const x2 = formatRational(-b + sqrtDelta, 2 * a);
    return `Δ = ${delta} > 0 ⇒ x₁ = ${x1}; x₂ = ${x2}`;
  }
  return `Δ = ${delta} > 0 ⇒ x = (${-b} ± √${delta}) / ${2 * a}`;
}

function extractMathSnippet(raw: string): string | null {
  const normalized = normalizeMathExpr(raw);
  // Look for the longest expression-like token sequence containing variable x
  const matches = normalized.match(
    /[0-9a-zA-Z()^+\-*/.\s]*x[0-9a-zA-Z()^+\-*/.\s]*/g
  );
  if (!matches) return null;

  for (const rawCandidate of matches) {
    const cleaned = rawCandidate
      .replace(/^[^0-9x(+-]+/i, "")
      .replace(/[^0-9x)]+$/i, "")
      .trim();
    if (!cleaned || cleaned.length > 80) continue;
    // Ensure only safe polynomial characters remain (single variable x)
    if (/^[0-9x()^+\-*/.\s]+$/.test(cleaned) && /[0-9^()+-]/.test(cleaned)) {
      return cleaned;
    }
  }
  return null;
}

export function verifyMathWithCas(message: string): CasVerifyBlock | null {
  try {
    const norm = normalizeText(message);
    const mathNorm = normalizeMathExpr(message);

    // 1. Polynomial division: "chia da thuc (P) cho (Q)"
    if (norm.includes("chia da thuc") || norm.includes("phep chia da thuc")) {
      const divMatch = mathNorm.match(
        /\(([^()]+x[^()]*)\)\s*(?:cho|:|\/)\s*\(([^()]+x[^()]*)\)/i
      );
      const pRaw = divMatch?.[1]?.trim();
      const qRaw = divMatch?.[2]?.trim();
      if (pRaw && qRaw) {
        const res: CasToolOutput = casPolyDivide(pRaw, qRaw);
        if (res.ok && res.text) {
          return {
            type: "cas_verify",
            title: "Chia đa thức (CAS huy-990 PRO xác thực)",
            operation: "divide",
            inputExpression: `(${pRaw}) ÷ (${qRaw})`,
            verifiedText: res.text,
            verifiedLatex: res.latex,
            note: "Tính toán đại số chính xác bằng nhân CAS xác định (không làm tròn số thực).",
            calculatorHref: "/calculator",
          };
        }
      }
    }

    // 2. Equation solving: "... = ..." containing x
    const eqMatch = mathNorm.match(
      /([0-9x()^+\-*/.\s]*x[0-9x()^+\-*/.\s]*)=([0-9x()^+\-*/.\s]+)/
    );
    if (
      eqMatch &&
      (norm.includes("giai") ||
        norm.includes("phuong trinh") ||
        norm.includes("tim x") ||
        norm.includes("nghiem"))
    ) {
      const lhs = eqMatch[1]?.trim();
      const rhs = eqMatch[2]?.trim();
      if (lhs && rhs && lhs.length <= 60 && rhs.length <= 40) {
        const combined = `(${lhs}) - (${rhs})`;
        const expanded = casExpand(combined);
        const factored = casFactor(combined);
        if (expanded.ok) {
          const rootsSummary = solveLowDegreeFromExpanded(expanded.text);
          const displayText = factored.ok
            ? `${factored.text} = 0`
            : `${expanded.text} = 0`;
          const displayLatex = factored.ok
            ? `${factored.latex} = 0`
            : `${expanded.latex} = 0`;
          return {
            type: "cas_verify",
            title: "Kiểm chứng phương trình (CAS huy-990 PRO)",
            operation: "solve",
            inputExpression: `${lhs} = ${rhs}`,
            verifiedText: displayText,
            verifiedLatex: displayLatex,
            rootsSummary,
            note: "Phương trình đã được quy về vế phải bằng 0 và kiểm chứng trực tiếp bằng lõi CAS.",
            calculatorHref: "/calculator",
          };
        }
      }
    }

    // 3. Factorization: "phan tich da thuc", "phan tich thanh nhan tu"
    if (
      norm.includes("phan tich da thuc") ||
      norm.includes("thanh nhan tu") ||
      norm.includes("factor")
    ) {
      const expr = extractMathSnippet(message);
      if (expr) {
        const res = casFactor(expr);
        if (res.ok && res.text) {
          return {
            type: "cas_verify",
            title: "Phân tích đa thức thành nhân tử (CAS xác thực)",
            operation: "factor",
            inputExpression: expr,
            verifiedText: res.text,
            verifiedLatex: res.latex,
            note: "Kết quả phân tích nhân tử được xác thực bằng thuật toán CAS chính xác của huy-990 PRO.",
            calculatorHref: "/calculator",
          };
        }
      }
    }

    // 4. Expansion / Simplification: "khai trien", "rut gon"
    if (
      norm.includes("khai trien") ||
      norm.includes("rut gon") ||
      norm.includes("expand")
    ) {
      const expr = extractMathSnippet(message);
      if (expr) {
        const res = casExpand(expr);
        if (res.ok && res.text) {
          return {
            type: "cas_verify",
            title: "Khai triển & Rút gọn đa thức (CAS xác thực)",
            operation: "expand",
            inputExpression: expr,
            verifiedText: res.text,
            verifiedLatex: res.latex,
            note: "Biểu thức đã được khai triển và rút gọn chính xác tuyệt đối bằng lõi CAS.",
            calculatorHref: "/calculator",
          };
        }
      }
    }
  } catch {
    // Immutable sandbox: never fail chat on unexpected math syntax
    return null;
  }

  return null;
}

// ============================================================================
// MAIN MESH ROUTER (MICRO-PROMPT + GENERATIVE BLOCKS)
// ============================================================================

export function resolveQuantumMesh(
  message: string,
  subject: string,
  grade: string
): MeshResolutionResult {
  const queryNorm = normalizeText(message);

  const scored = QUANTUM_MESH_NODES.map((node) => ({
    node,
    score: node.scoreMatch(queryNorm, subject, grade),
  }))
    .filter((entry) => entry.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const matchedNodes = scored.map((s) => s.node);
  const casVerification = verifyMathWithCas(message);

  // Build compact Micro-Prompt strictly within C_budget
  const microParts: string[] = [];
  if (casVerification) {
    microParts.push(
      `[KIỂM CHỨNG ĐẠI SỐ XÁC ĐỊNH — CAS huy-990 PRO (BẮT BUỘC KHỚP KẾT QUẢ NÀY)]\n` +
        `• Biểu thức gốc: ${casVerification.inputExpression}\n` +
        `• Kết quả CAS chuẩn xác: ${casVerification.verifiedText}` +
        (casVerification.rootsSummary
          ? `\n• Kết luận nghiệm chuẩn xác: ${casVerification.rootsSummary}`
          : "")
    );
  }
  for (const node of matchedNodes) {
    microParts.push(node.toMicroPrompt());
  }

  // Assemble Generative UI blocks (capped at 3 to keep chat clean & fast)
  const generativeBlocks: GenerativeBlock[] = [];
  if (casVerification) {
    generativeBlocks.push(casVerification);
  }

  for (const node of matchedNodes) {
    for (const block of node.toGenerativeBlocks()) {
      if (generativeBlocks.length >= 3) break;
      const alreadySameType = generativeBlocks.some((b) => b.type === block.type);
      if (!alreadySameType) {
        generativeBlocks.push(block);
      }
    }
  }

  return {
    matchedNodes,
    matchedNodeIds: matchedNodes.map((n) => n.id),
    microPromptAddon: microParts.join("\n\n"),
    generativeBlocks,
    casVerification,
  };
}

// ============================================================================
// AGENT-READY EXPORTS (JSON-LD & MCP MANIFEST FOR /api/knowledge)
// ============================================================================

export function queryMeshNodes(filters: {
  subject?: string;
  grade?: string;
  kind?: string;
  q?: string;
}): BaseQuantumNode[] {
  const subjFilter = filters.subject ? normalizeText(filters.subject) : "";
  const gradeFilter = filters.grade ? filters.grade.replace(/\D+/g, "") : "";
  const kindFilter = filters.kind?.toLowerCase().trim() ?? "";
  const qFilter = filters.q ? normalizeText(filters.q) : "";

  return QUANTUM_MESH_NODES.filter((node) => {
    if (kindFilter && node.kind !== kindFilter) return false;
    if (
      subjFilter &&
      normalizeText(node.subject) !== subjFilter &&
      normalizeText(node.subject) !== "tat ca"
    ) {
      return false;
    }
    if (
      gradeFilter &&
      !node.grades.includes("all") &&
      !node.grades.includes(gradeFilter)
    ) {
      return false;
    }
    if (qFilter) {
      const haystack = normalizeText(
        `${node.id} ${node.title} ${node.summary} ${node.keywords.join(" ")}`
      );
      if (!haystack.includes(qFilter)) return false;
    }
    return true;
  });
}

export function getMcpToolManifest() {
  return {
    protocol: "mcp-ready-http-json",
    provider: "Điểm 10+ Online (MMP 2.0 Knowledge Mesh)",
    tools: [
      {
        name: "search_d10_knowledge_mesh",
        description:
          "Tra cứu nút tri thức chuẩn SGK KNTT (Toán, Lý, Hóa, Tin) và thông tin khóa học chính thức của Điểm 10+.",
        endpoint: "/api/knowledge",
        method: "GET",
        parameters: {
          subject: "Tên môn học (Toán học, Vật lí, Hóa học, Tin học)",
          grade: "Khối lớp từ 6 đến 12",
          kind: "topic | course",
          q: "Từ khóa tìm kiếm",
        },
      },
      {
        name: "ask_d10_ichat_tutor",
        description:
          "Gửi câu hỏi học tập tới Gia sư AI iChat có kiểm chứng đại số CAS huy-990 PRO và trả về khối Generative UI.",
        endpoint: "/api/chat",
        method: "POST",
        parameters: {
          message: "Câu hỏi học sinh hoặc biểu thức cần giải/kiểm chứng",
          subject: "Môn học",
          grade: "Khối lớp",
        },
      },
    ],
  };
}
