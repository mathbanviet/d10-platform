import {
  casExpand,
  casFactor,
  casPolyDivide,
  type CasToolOutput,
} from "../app/calculator/casAlgebraEngine";
import {
  KHTN_DRIVE_CATALOG,
  type DriveResourceRef,
} from "./khtnDriveCatalog";
import { MATH_THCS_DRIVE_CATALOG } from "./mathThcsDriveCatalog";
import { MATH_THPT_DRIVE_CATALOG } from "./mathThptDriveCatalog";
import { PHYSICS_THPT_DRIVE_CATALOG } from "./physicsThptDriveCatalog";
import { CHEMISTRY_THPT_DRIVE_CATALOG } from "./chemistryThptDriveCatalog";
import { BIOLOGY_THPT_DRIVE_CATALOG } from "./biologyThptDriveCatalog";
import { LITERATURE_THCS_DRIVE_CATALOG } from "./literatureThcsDriveCatalog";
import { LITERATURE_THPT_DRIVE_CATALOG } from "./literatureThptDriveCatalog";
import { ENGLISH_THCS_DRIVE_CATALOG } from "./englishThcsDriveCatalog";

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

export interface WorkedExample {
  problem: string;
  steps: string[];
  finalAnswer: string;
}

export interface TopicFaq {
  q: string;
  a: string;
}

export interface SubjectTopicNodeConfig extends Omit<BaseQuantumNodeConfig, "kind"> {
  formulaHints: string[];
  pitfalls: string[];
  workedExample?: WorkedExample;
  sampleCasPrompt?: string;
  faqs?: TopicFaq[];
  driveResources?: DriveResourceRef[];
  huy990Guide?: Omit<Huy990GuideBlock, "type" | "nodeId">;
  quiz?: Omit<InteractiveQuizBlock, "type" | "nodeId">;
}

export class SubjectTopicNode extends BaseQuantumNode {
  public readonly formulaHints: string[];
  public readonly pitfalls: string[];
  public readonly workedExample?: WorkedExample;
  public readonly sampleCasPrompt?: string;
  public readonly faqs: TopicFaq[];
  public readonly driveResources: DriveResourceRef[];
  public readonly huy990Guide?: Omit<Huy990GuideBlock, "type" | "nodeId">;
  public readonly quiz?: Omit<InteractiveQuizBlock, "type" | "nodeId">;

  constructor(config: SubjectTopicNodeConfig) {
    super({ ...config, kind: "topic" });
    this.formulaHints = config.formulaHints;
    this.pitfalls = config.pitfalls;
    this.workedExample = config.workedExample;
    this.sampleCasPrompt = config.sampleCasPrompt;
    this.faqs = config.faqs ?? [];
    this.driveResources = config.driveResources ?? [];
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
      url: `${SITE_BASE_URL}/tri-thuc/${this.id}`,
      provider: {
        "@type": "EducationalOrganization",
        name: "Điểm 10+ Online",
        url: SITE_BASE_URL,
      },
    };
  }

  public toFaqJsonLd(): Record<string, unknown> | null {
    if (this.faqs.length === 0) return null;
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: this.faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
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
    sampleCasPrompt: "Phân tích đa thức thành nhân tử x^2 - 5x + 6",
    workedExample: {
      problem: "Phân tích đa thức A = x³ - 5x² + 6x thành nhân tử.",
      steps: [
        "Bước 1 — Đặt nhân tử chung x: A = x(x² - 5x + 6).",
        "Bước 2 — Tách hạng tử bậc nhất: x² - 5x + 6 = x² - 2x - 3x + 6 = x(x - 2) - 3(x - 2) = (x - 2)(x - 3).",
        "Bước 3 — Ghép lại hoàn chỉnh: A = x(x - 2)(x - 3).",
      ],
      finalAnswer: "A = x(x - 2)(x - 3).",
    },
    faqs: [
      {
        q: "Thứ tự ưu tiên các phương pháp phân tích đa thức thành nhân tử là gì?",
        a: "Luôn kiểm tra đặt nhân tử chung trước, tiếp theo là 7 hằng đẳng thức đáng nhớ, nhóm hạng tử, và cuối cùng là tách hạng tử bậc hai.",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["8"].resources,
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
    sampleCasPrompt: "Giải phương trình 2x^2 - 5x + 2 = 0",
    workedExample: {
      problem: "Giải phương trình 2x² - 5x + 2 = 0 và tính tổng, tích hai nghiệm.",
      steps: [
        "Xác định hệ số: a = 2, b = -5, c = 2.",
        "Tính biệt thức Δ = (-5)² - 4·2·2 = 25 - 16 = 9 > 0 ⇒ √Δ = 3.",
        "Hai nghiệm phân biệt: x₁ = (5 - 3)/4 = 1/2; x₂ = (5 + 3)/4 = 2.",
        "Kiểm tra nhanh theo Viète: S = x₁ + x₂ = 5/2; P = x₁·x₂ = 1.",
      ],
      finalAnswer: "x₁ = 1/2; x₂ = 2.",
    },
    faqs: [
      {
        q: "Khi tìm tham số m bằng định lí Viète hay bị trừ điểm nhất ở đâu?",
        a: "Nhiều học sinh quên viết điều kiện tồn tại 2 nghiệm (a ≠ 0 và Δ ≥ 0 hoặc Δ > 0) và quên đối chiếu lại giá trị m vừa tìm được với điều kiện đó.",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["9"].resources,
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
    workedExample: {
      problem: "Tìm các khoảng đơn điệu và điểm cực trị của hàm số y = x³ - 3x + 2.",
      steps: [
        "Tập xác định: D = ℝ. Tính đạo hàm: y' = 3x² - 3.",
        "Giải y' = 0 ⇔ x = -1 hoặc x = 1.",
        "Xét dấu y': y' > 0 trên (-∞; -1) và (1; +∞); y' < 0 trên (-1; 1).",
        "Kết luận cực trị: Hàm số đạt cực đại tại x = -1 (y_CĐ = 4) và đạt cực tiểu tại x = 1 (y_CT = 0).",
      ],
      finalAnswer:
        "Đồng biến trên (-∞; -1) và (1; +∞); nghịch biến trên (-1; 1); CĐ(-1; 4), CT(1; 0).",
    },
    faqs: [
      {
        q: "Hàm số phân thức (ax² + bx + c)/(dx + e) có tiệm cận xiên khi nào?",
        a: "Khi tử thức không chia hết cho mẫu thức (nghiệm của mẫu không là nghiệm của tử), chia đa thức tử cho mẫu ta được y = px + q + r/(dx + e) thì y = px + q là đường tiệm cận xiên.",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["12"].resources,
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
    workedExample: {
      problem:
        "Trong không gian Oxyz, tính khoảng cách từ điểm M(1; 2; -1) đến mặt phẳng (P): 2x - y + 2z - 4 = 0.",
      steps: [
        "Thay tọa độ M(1; 2; -1) vào vế trái phương trình (P): |2·1 - 2 + 2·(-1) - 4| = |-6| = 6.",
        "Tính độ dài vectơ pháp tuyến n⃗ = (2; -1; 2): √(2² + (-1)² + 2²) = √9 = 3.",
        "Khoảng cách: d(M, (P)) = 6 / 3 = 2.",
      ],
      finalAnswer: "d(M, (P)) = 2.",
    },
    faqs: [
      {
        q: "Làm sao đọc nhanh tâm và bán kính mặt cầu từ phương trình tổng quát?",
        a: "Với x² + y² + z² - 2ax - 2by - 2cz + d = 0, tâm I(a; b; c) là hệ số của x, y, z chia cho (-2) và bán kính R = √(a² + b² + c² - d) với điều kiện a² + b² + c² - d > 0.",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["12"].resources,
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
    workedExample: {
      problem:
        "Cho 5,6 gam iron (Fe) tác dụng hoàn toàn với dung dịch hydrochloric acid (HCl) dư. Tính thể tích khí hydrogen (H₂) thu được ở điều kiện chuẩn (25°C, 1 bar).",
      steps: [
        "Tính số mol Fe: n(Fe) = 5,6 / 56 = 0,1 (mol).",
        "Phương trình hóa học: Fe + 2HCl → FeCl₂ + H₂↑ ⇒ n(H₂) = n(Fe) = 0,1 (mol).",
        "Thể tích khí H₂ ở điều kiện chuẩn (24,79 L/mol): V = 0,1 · 24,79 = 2,479 (lít).",
      ],
      finalAnswer: "V = 2,479 lít.",
    },
    faqs: [
      {
        q: "Tại sao chương trình Hóa học mới dùng 24,79 L/mol thay vì 22,4 L/mol?",
        a: "Theo chuẩn IUPAC và GDPT 2018, điều kiện chuẩn được quy ước ở 25°C (298 K) và áp suất 1 bar, nên 1 mol khí bất kì chiếm thể tích 24,79 lít.",
      },
    ],
    driveResources: CHEMISTRY_THPT_DRIVE_CATALOG["10"].resources,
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
    workedExample: {
      problem:
        "Đặt hiệu điện thế U = 12 V vào hai đầu điện trở R = 24 Ω. Tính cường độ dòng điện I chạy qua điện trở và công suất tỏa nhiệt P.",
      steps: [
        "Tóm tắt chuẩn SI: U = 12 V, R = 24 Ω.",
        "Áp dụng định luật Ôm: I = U / R = 12 / 24 = 0,5 (A).",
        "Công suất tiêu thụ: P = U · I = 12 · 0,5 = 6 (W).",
      ],
      finalAnswer: "I = 0,5 A và P = 6 W.",
    },
    faqs: [
      {
        q: "Khi nào cần đổi đơn vị trước khi tính công suất điện?",
        a: "Luôn đổi mA sang A (chia 1000), kΩ sang Ω (nhân 1000), phút sang giây trước khi thay vào P = U·I hay Q = I²Rt.",
      },
    ],
    driveResources: PHYSICS_THPT_DRIVE_CATALOG["11"].resources,
  }),

  new SubjectTopicNode({
    id: "math-06-ucln-bcnn",
    subject: "Toán học",
    grades: ["6", "7"],
    title: "Ước chung lớn nhất (ƯCLN) & Bội chung nhỏ nhất (BCNN) — Toán 6 KNTT",
    summary:
      "Phân tích số ra thừa số nguyên tố để tìm ƯCLN (tích thừa số chung, số mũ nhỏ nhất) và BCNN (tích thừa số chung & riêng, số mũ lớn nhất).",
    keywords: [
      "ucln",
      "bcnn",
      "uoc chung lon nhat",
      "boi chung nho nhat",
      "thua so nguyen to",
      "so nguyen to",
      "chia het",
      "toan 6",
    ],
    formulaHints: [
      "ƯCLN(a, b) × BCNN(a, b) = a × b (với a, b nguyên dương)",
      "Hai số nguyên tố cùng nhau khi ƯCLN(a, b) = 1",
    ],
    pitfalls: [
      "Nhầm quy tắc lấy số mũ nhỏ nhất (ƯCLN) với số mũ lớn nhất (BCNN)",
      "Quên lấy cả thừa số nguyên tố riêng khi tìm BCNN",
    ],
    workedExample: {
      problem: "Tìm ƯCLN(24, 36) và BCNN(24, 36) bằng cách phân tích ra thừa số nguyên tố.",
      steps: [
        "Phân tích: 24 = 2³ · 3 và 36 = 2² · 3².",
        "Thừa số nguyên tố chung là 2 và 3 → ƯCLN(24, 36) = 2² · 3 = 12.",
        "Lấy số mũ lớn nhất của các thừa số → BCNN(24, 36) = 2³ · 3² = 8 · 9 = 72.",
      ],
      finalAnswer: "ƯCLN(24, 36) = 12; BCNN(24, 36) = 72.",
    },
    faqs: [
      {
        q: "Làm sao phân biệt nhanh bài toán lời văn dùng ƯCLN hay BCNN?",
        a: "Bài toán chia đều thành nhiều phần/nhóm lớn nhất thường dùng ƯCLN; bài toán tìm thời điểm cùng gặp lại/xếp vừa đủ nhỏ nhất thường dùng BCNN.",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["6"].resources,
    huy990Guide: {
      title: "Tìm nhanh ƯCLN (GCD), BCNN (LCM) & FACT trên huy-990 PRO",
      modeName: "Số học (GCD / LCM / FACT)",
      keys: ["ALPHA", "GCD / LCM", "Nhập 24, 36", "="],
      tip: "Dùng phím FACT để phân tích tức thì một số lớn ra tích các thừa số nguyên tố.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Giá trị của ƯCLN(18, 24) và BCNN(18, 24) lần lượt là:",
      options: ["6 và 72", "3 và 72", "6 và 48", "12 và 36"],
      correctIndex: 0,
      explanation:
        "18 = 2 · 3², 24 = 2³ · 3 ⇒ ƯCLN = 2 · 3 = 6 và BCNN = 2³ · 3² = 72.",
      followUpPrompt:
        "Cho mình thêm 2 bài toán lời văn thực tế ứng dụng ƯCLN và BCNN (Toán 6 KNTT) có lời giải từng bước.",
    },
  }),

  new SubjectTopicNode({
    id: "math-07-ti-le-thuc",
    subject: "Toán học",
    grades: ["7", "8"],
    title: "Tỉ lệ thức & Tính chất của dãy tỉ số bằng nhau — Toán 7 KNTT",
    summary:
      "Nhận biết tỉ lệ thức a/b = c/d ⇔ a·d = b·c và vận dụng tính chất dãy tỉ số bằng nhau để giải bài toán chia tỉ lệ trong thực tế.",
    keywords: [
      "ti le thuc",
      "day ti so bang nhau",
      "ti le thuan",
      "ti le nghich",
      "toan 7",
    ],
    formulaHints: [
      "a/b = c/d ⇔ a·d = b·c (b, d ≠ 0)",
      "a/b = c/d = (a + c)/(b + d) = (a - c)/(b - d)",
    ],
    pitfalls: [
      "Cộng tử với nhau nhưng quên kiểm tra mẫu cộng lại có khác 0 không",
      "Nhầm hệ số khi đề cho dạng 2x = 3y (phải viết thành x/3 = y/2)",
    ],
    workedExample: {
      problem: "Tìm hai số x, y biết x/3 = y/5 và x + y = 32.",
      steps: [
        "Áp dụng tính chất dãy tỉ số bằng nhau: x/3 = y/5 = (x + y)/(3 + 5) = 32/8 = 4.",
        "Suy ra x = 3 · 4 = 12 và y = 5 · 4 = 20.",
      ],
      finalAnswer: "x = 12 và y = 20.",
    },
    faqs: [
      {
        q: "Làm thế nào đổi đẳng thức 2x = 3y sang tỉ lệ thức chuẩn?",
        a: "Chia cả hai vế cho 6 (BCNN của 2 và 3), ta được x/3 = y/2.",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["7"].resources,
    quiz: {
      question: "Biết x/2 = y/5 và y - x = 15. Giá trị của x và y lần lượt là:",
      options: ["x = 10; y = 25", "x = 5; y = 20", "x = 6; y = 21", "x = 12; y = 27"],
      correctIndex: 0,
      explanation:
        "x/2 = y/5 = (y - x)/(5 - 2) = 15/3 = 5 ⇒ x = 10, y = 25.",
      followUpPrompt:
        "Cho mình 2 bài tập nâng cao về dãy tỉ số bằng nhau Toán 7 KNTT có liên quan đến 3 đại lượng x, y, z.",
    },
  }),

  new SubjectTopicNode({
    id: "math-09-he-phuong-trinh",
    subject: "Toán học",
    grades: ["9", "10"],
    title: "Hệ phương trình bậc nhất hai ẩn & Giải bài toán bằng cách lập hệ",
    summary:
      "Giải hệ hai phương trình bậc nhất hai ẩn bằng phương pháp thế, cộng đại số và đặt ẩn phụ — dạng bài chắc chắn có trong đề thi vào lớp 10.",
    keywords: [
      "he phuong trinh",
      "bac nhat hai an",
      "phuong phap the",
      "cong dai so",
      "lap he phuong trinh",
      "thi vao 10",
    ],
    formulaHints: [
      "Hệ { a₁x + b₁y = c₁ ; a₂x + b₂y = c₂ } có nghiệm duy nhất khi a₁/a₂ ≠ b₁/b₂",
      "4 bước lập hệ: Chọn ẩn & đặt ĐK → Biểu diễn đại lượng → Lập & giải hệ → Đối chiếu ĐK & kết luận",
    ],
    pitfalls: [
      "Quên điều kiện xác định của ẩn (nguyên dương, lớn hơn 0, vận tốc > vận tốc dòng nước)",
      "Không đổi đơn vị thời gian sang giờ (ví dụ 30 phút = 1/2 giờ)",
    ],
    workedExample: {
      problem: "Giải hệ phương trình: { 2x + y = 7 ; x - y = 2 }.",
      steps: [
        "Cộng từng vế hai phương trình: (2x + y) + (x - y) = 7 + 2 ⇔ 3x = 9 ⇔ x = 3.",
        "Thay x = 3 vào phương trình thứ hai: 3 - y = 2 ⇔ y = 1.",
      ],
      finalAnswer: "Hệ phương trình có nghiệm duy nhất (x; y) = (3; 1).",
    },
    faqs: [
      {
        q: "Khi giải hệ trên máy tính huy-990 PRO cần lưu ý điều gì?",
        a: "Phải chuyển hệ về đúng dạng chuẩn ax + by = c (hằng số c nằm ở vế phải) trước khi nhập hệ số.",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["9"].resources,
    huy990Guide: {
      title: "Giải nhanh hệ phương trình 2 ẩn / 3 ẩn trên huy-990 PRO",
      modeName: "EQN → Hệ phương trình tuyến tính",
      keys: ["MODE", "EQN", "Hệ 2 ẩn (ax+by=c)", "Nhập a₁, b₁, c₁, a₂, b₂, c₂", "="],
      tip: "Luôn đưa hệ số tự do sang vế phải (dạng ax + by = c) trước khi bấm máy kiểm tra.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Nghiệm (x; y) của hệ phương trình { x + y = 5 ; 2x - y = 1 } là:",
      options: ["(2; 3)", "(3; 2)", "(1; 4)", "(4; 1)"],
      correctIndex: 0,
      explanation:
        "Cộng hai phương trình: 3x = 6 ⇒ x = 2, suy ra y = 5 - 2 = 3.",
      followUpPrompt:
        "Cho mình 1 bài toán năng suất/chuyển động giải bằng cách lập hệ phương trình chuẩn đề thi vào lớp 10.",
    },
  }),

  new SubjectTopicNode({
    id: "math-11-luong-giac",
    subject: "Toán học",
    grades: ["10", "11", "12"],
    title: "Công thức lượng giác & Phương trình lượng giác cơ bản — Toán 11 KNTT",
    summary:
      "Hệ thống công thức cộng, nhân đôi, hạ bậc và cách giải 4 phương trình lượng giác cơ bản sin x = m, cos x = m, tan x = m, cot x = m.",
    keywords: [
      "luong giac",
      "phuong trinh luong giac",
      "sin",
      "cos",
      "tan",
      "cot",
      "cong thuc nhan doi",
      "ha bac",
      "toan 11",
    ],
    formulaHints: [
      "sin²x + cos²x = 1; sin(2x) = 2·sin(x)·cos(x); cos(2x) = 2cos²x - 1 = 1 - 2sin²x",
      "sin x = sin α ⇔ x = α + k2π hoặc x = π - α + k2π (k ∈ ℤ)",
      "cos x = cos α ⇔ x = ±α + k2π (k ∈ ℤ)",
    ],
    pitfalls: [
      "Nhầm đơn vị độ (°) và radian (rad) trong cùng một họ nghiệm",
      "Quên điều kiện xác định của tan x (cos x ≠ 0) và cot x (sin x ≠ 0)",
    ],
    workedExample: {
      problem: "Giải phương trình lượng giác cơ bản: 2·sin(x) - 1 = 0.",
      steps: [
        "Biến đổi: sin(x) = 1/2 = sin(π/6).",
        "Áp dụng công thức nghiệm sin x = sin α: x = π/6 + k2π hoặc x = π - π/6 + k2π = 5π/6 + k2π (k ∈ ℤ).",
      ],
      finalAnswer: "x = π/6 + k2π hoặc x = 5π/6 + k2π (k ∈ ℤ).",
    },
    faqs: [
      {
        q: "Khi nào phương trình sin x = m vô nghiệm?",
        a: "Vì -1 ≤ sin x ≤ 1 với mọi x ∈ ℝ nên phương trình vô nghiệm khi |m| > 1 (tức m < -1 hoặc m > 1).",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["11"].resources,
    huy990Guide: {
      title: "Chuyển chế độ Radian & kiểm tra nghiệm lượng giác trên huy-990 PRO",
      modeName: "DEG / RAD & TABLE",
      keys: ["SHIFT", "SETUP", "Đơn vị góc → RAD", "Thử giá trị x"],
      tip: "Khi đề bài có π, luôn kiểm tra biểu tượng RAD trên màn hình máy tính để tránh sai giá trị sin/cos.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Phương trình cos(x) = 1/2 có họ nghiệm là (với k ∈ ℤ):",
      options: [
        "x = ±π/3 + k2π",
        "x = ±π/6 + k2π",
        "x = π/3 + kπ",
        "x = ±2π/3 + k2π",
      ],
      correctIndex: 0,
      explanation: "Ta có cos(π/3) = 1/2 ⇒ x = ±π/3 + k2π (k ∈ ℤ).",
      followUpPrompt:
        "Hướng dẫn mình mẹo nhớ nhanh bảng giá trị lượng giác đặc biệt và giải 2 phương trình lượng giác Toán 11 KNTT.",
    },
  }),

  new SubjectTopicNode({
    id: "math-12-tich-phan",
    subject: "Toán học",
    grades: ["12"],
    title: "Nguyên hàm, Tích phân & Ứng dụng diện tích – thể tích — Toán 12 KNTT",
    summary:
      "Bảng nguyên hàm cơ bản, công thức Newton–Leibniz tính tích phân xác định và ứng dụng tính diện tích hình phẳng, thể tích khối tròn xoay.",
    keywords: [
      "nguyen ham",
      "tich phan",
      "dien tich hinh phang",
      "the tich khoi tron xoay",
      "newton leibniz",
      "toan 12",
      "thi thpt",
    ],
    formulaHints: [
      "∫ x^α dx = x^(α+1)/(α+1) + C (α ≠ -1); ∫ (1/x) dx = ln|x| + C",
      "∫[a→b] f(x) dx = F(b) - F(a)",
      "Diện tích hình phẳng: S = ∫[a→b] |f(x) - g(x)| dx; Thể tích tròn xoay Ox: V = π ∫[a→b] [f(x)]² dx",
    ],
    pitfalls: [
      "Quên hằng số + C khi tìm họ nguyên hàm",
      "Quên dấu giá trị tuyệt đối |f(x) - g(x)| khi tính diện tích hình phẳng hoặc quên nhân hệ số π khi tính thể tích",
    ],
    workedExample: {
      problem: "Tính tích phân I = ∫[0→2] (3x² - 2x + 1) dx.",
      steps: [
        "Tìm một nguyên hàm: F(x) = x³ - x² + x.",
        "Áp dụng công thức Newton–Leibniz: I = F(2) - F(0) = (2³ - 2² + 2) - 0 = 8 - 4 + 2 = 6.",
      ],
      finalAnswer: "I = 6.",
    },
    faqs: [
      {
        q: "Làm sao kiểm tra nhanh kết quả tích phân trắc nghiệm bằng máy tính?",
        a: "Bấm phím tích phân ∫dx trên huy-990 PRO để tính giá trị thập phân gần đúng rồi trừ đi từng đáp án A, B, C, D — đáp án nào cho kết quả bằng 0 là chính xác.",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["12"].resources,
    huy990Guide: {
      title: "Tính tích phân xác định & kiểm tra nguyên hàm trên huy-990 PRO",
      modeName: "Giải tích (∫dx & d/dx)",
      keys: ["∫dx", "Nhập hàm 3x²-2x+1", "Nhập cận 0 và 2", "="],
      tip: "Để kiểm tra nguyên hàm F(x), tính đạo hàm d/dx của F(x) tại x = 1.5 và so với f(1.5).",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Giá trị của tích phân ∫[0→1] (2x + 1) dx bằng:",
      options: ["2", "1", "3", "3/2"],
      correctIndex: 0,
      explanation: "Nguyên hàm là x² + x. Thay cận từ 0 đến 1: (1² + 1) - 0 = 2.",
      followUpPrompt:
        "Cho mình 2 câu hỏi ứng dụng tích phân tính diện tích hình phẳng và thể tích khối tròn xoay chuẩn đề THPT 2026.",
    },
  }),

  // ==================== KHO TRI THỨC KHTN 6–9 (ĐỒNG BỘ TỪ GOOGLE DRIVE KHTN_SGK_SBT NH 26–27) ====================
  new SubjectTopicNode({
    id: "khtn-06-luc-nang-luong-te-bao",
    subject: "Khoa học tự nhiên",
    grades: ["6"],
    title: "KHTN 6 KNTT: Đo lường, Tế bào, Chất quanh ta, Lực & Năng lượng (NH 26–27)",
    summary:
      "Trọn bộ kiến thức lõi KHTN Lớp 6 theo PPCT 2026–2027: Đo chiều dài/khối lượng/thời gian/nhiệt độ, Tế bào & Đa dạng sinh vật (Vi khuẩn, Virus, Khóa lưỡng phân), Oxygen – Không khí, Biểu diễn lực, Lực ma sát và Chuyển hóa năng lượng.",
    keywords: [
      "khtn 6",
      "khoa hoc tu nhien 6",
      "te bao",
      "khoa luong phan",
      "luc ma sat",
      "trong luong",
      "bien dang lo xo",
      "oxygen",
      "chuyen hoa nang luong",
    ],
    formulaHints: [
      "Liên hệ trọng lượng và khối lượng: P = 10 · m (P tính bằng Newton N, m tính bằng kg)",
      "Đổi nhiệt độ: T(°C) → t(°F) = 1,8 · t(°C) + 32; 1 m = 100 cm = 1000 mm",
      "Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi cơ thể sống (màng tế bào, tế bào chất, vùng nhân/nhân)",
    ],
    pitfalls: [
      "Nhầm khối lượng m (kg) với trọng lượng P (N) khi tính lực hút của Trái Đất",
      "Quên đặt mắt nhìn vuông góc với vạch chia khi đo chiều dài bằng thước hoặc đo thể tích bằng bình chia độ",
    ],
    workedExample: {
      problem:
        "Một túi sách có khối lượng 2,5 kg. Tính trọng lượng của túi sách và nêu phương, chiều của trọng lực tác dụng lên túi.",
      steps: [
        "Đổi đơn vị chuẩn: m = 2,5 kg.",
        "Áp dụng công thức trọng lượng: P = 10 · m = 10 · 2,5 = 25 (N).",
        "Trọng lực có phương thẳng đứng và chiều hướng về tâm Trái Đất (từ trên xuống dưới).",
      ],
      finalAnswer: "P = 25 N; phương thẳng đứng, chiều hướng xuống dưới.",
    },
    faqs: [
      {
        q: "Lực ma sát có phải lúc nào cũng có hại không?",
        a: "Không. Lực ma sát trượt có thể cản trở chuyển động, nhưng lực ma sát nghỉ và ma sát giữa đế giày/lốp xe với mặt đường lại cực kỳ có ích giúp người đi lại và xe phanh an toàn.",
      },
    ],
    driveResources: KHTN_DRIVE_CATALOG["6"].resources,
    huy990Guide: {
      title: "Đổi đơn vị đo chiều dài, khối lượng & nhiệt độ trên huy-990 PRO",
      modeName: "Vật lí & Đổi đơn vị SI",
      keys: ["MODE", "VẬT LÍ", "Đổi đơn vị", "Nhập giá trị", "="],
      tip: "Luôn đổi khối lượng từ gam (g) sang kilôgam (kg) bằng cách chia 1000 trước khi tính trọng lượng P = 10m.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Một vật có khối lượng 500 g thì có trọng lượng bằng bao nhiêu Newton?",
      options: ["5 N", "50 N", "500 N", "0,5 N"],
      correctIndex: 0,
      explanation: "Đổi 500 g = 0,5 kg ⇒ Trọng lượng P = 10 · 0,5 = 5 N.",
      followUpPrompt:
        "Tóm tắt cho mình sơ đồ so sánh tế bào nhân sơ, tế bào nhân thực và bài tập về lực ma sát KHTN 6 KNTT.",
    },
  }),

  new SubjectTopicNode({
    id: "khtn-07-toc-do-nguyen-tu-quang-hop",
    subject: "Khoa học tự nhiên",
    grades: ["7"],
    title: "KHTN 7 KNTT: Nguyên tử – Bảng tuần hoàn, Tốc độ – Âm thanh & Quang hợp – Hô hấp (NH 26–27)",
    summary:
      "Hệ thống hóa 4 mạch lõi KHTN Lớp 7 theo PPCT 2026–2027: Cấu tạo nguyên tử & Phân tử, Tốc độ chuyển động & Đồ thị quãng đường – thời gian, Sóng âm & Phản xạ âm, Quang hợp – Hô hấp tế bào & Sinh sản ở sinh vật.",
    keywords: [
      "khtn 7",
      "khoa hoc tu nhien 7",
      "toc do",
      "do thi quang duong thoi gian",
      "nguyen tu",
      "bang tuan hoan",
      "song am",
      "quang hop",
      "ho hap te bao",
    ],
    formulaHints: [
      "Tốc độ chuyển động: v = s / t (1 m/s = 3,6 km/h; đổi km/h sang m/s chia cho 3,6)",
      "Nguyên tử trung hòa về điện: Số proton (p) = Số electron (e); Khối lượng nguyên tử ≈ số p + số n (amu)",
      "Phương trình chữ Quang hợp: Nước + Carbon dioxide —(Ánh sáng, Diệp lục)→ Glucose + Oxygen",
    ],
    pitfalls: [
      "Lấy quãng đường (km) chia cho thời gian (phút) mà quên đổi phút sang giờ",
      "Nhầm tốc độ truyền âm: âm truyền nhanh nhất trong chất rắn > chất lỏng > chất khí và KHÔNG truyền được trong chân không",
    ],
    workedExample: {
      problem:
        "Một học sinh đạp xe từ nhà đến trường dài 3,6 km hết 15 phút. Tính tốc độ của học sinh theo đơn vị km/h và m/s.",
      steps: [
        "Đổi thời gian: t = 15 phút = 15 / 60 = 0,25 giờ.",
        "Tính tốc độ theo km/h: v = s / t = 3,6 / 0,25 = 14,4 km/h.",
        "Đổi sang m/s: v = 14,4 / 3,6 = 4 m/s.",
      ],
      finalAnswer: "v = 14,4 km/h = 4 m/s.",
    },
    faqs: [
      {
        q: "Làm sao phân biệt nhanh đơn chất và hợp chất ở KHTN 7?",
        a: "Đơn chất chỉ tạo nên từ 1 nguyên tố hóa học (VD: O₂, Fe, H₂); hợp chất tạo nên từ 2 nguyên tố hóa học trở lên (VD: H₂O, CO₂, NaCl).",
      },
    ],
    driveResources: KHTN_DRIVE_CATALOG["7"].resources,
    huy990Guide: {
      title: "Tra Bảng tuần hoàn & đổi đơn vị tốc độ trên huy-990 PRO",
      modeName: "Hóa học / Vật lí",
      keys: ["MODE", "HÓA HỌC / VẬT LÍ", "Tra khối lượng nguyên tử / Đổi km/h ↔ m/s"],
      tip: "Nhớ mẹo: m/s → km/h nhân 3,6; km/h → m/s chia 3,6.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Một ô tô chạy với tốc độ 72 km/h. Tốc độ đó theo đơn vị m/s là:",
      options: ["20 m/s", "7,2 m/s", "15 m/s", "36 m/s"],
      correctIndex: 0,
      explanation: "Đổi từ km/h sang m/s: 72 / 3,6 = 20 m/s.",
      followUpPrompt:
        "Cho mình 2 bài tập vẽ và đọc đồ thị quãng đường – thời gian kèm câu hỏi về cấu tạo nguyên tử KHTN 7 KNTT.",
    },
  }),

  new SubjectTopicNode({
    id: "khtn-08-mol-ap-suat-archimedes",
    subject: "Khoa học tự nhiên",
    grades: ["8"],
    title: "KHTN 8 KNTT: Mol – Nồng độ – Acid/Base/Muối, Khối lượng riêng, Áp suất & Archimedes (NH 26–27)",
    summary:
      "Trọn bộ kiến thức trọng tâm KHTN Lớp 8 theo PPCT 2026–2027: Phản ứng hóa học, Định luật bảo toàn khối lượng, Mol & 24,79 L/mol, Nồng độ C% / C_M, Acid–Base–pH–Oxide–Muối, Khối lượng riêng, Áp suất, Lực đẩy Archimedes, Moment lực và Mạch điện.",
    keywords: [
      "khtn 8",
      "khoa hoc tu nhien 8",
      "mol",
      "nong do phan tram",
      "bao toan khoi luong",
      "thang ph",
      "khoi luong rieng",
      "ap suat",
      "luc day archimedes",
      "moment luc",
    ],
    formulaHints: [
      "Số mol khí ở điều kiện chuẩn (25°C, 1 bar): n = V / 24,79; C% = (m_ct / m_dd) · 100%; C_M = n / V_dd",
      "Khối lượng riêng: D = m / V; Áp suất: p = F / S (Pa = N/m²); Lực đẩy Archimedes: F_A = d · V",
      "Thang pH: pH < 7 môi trường Acid; pH = 7 trung tính; pH > 7 môi trường Base",
    ],
    pitfalls: [
      "Vẫn chia thể tích khí cho 22,4 thay vì 24,79 L/mol theo chuẩn điều kiện chuẩn GDPT 2018",
      "Quên đổi diện tích bị ép S từ cm² sang m² (1 m² = 10.000 cm²) khi tính áp suất p = F / S",
    ],
    workedExample: {
      problem:
        "Hòa tan 20 g muối ăn (NaCl) vào 180 g nước thu được dung dịch muối. Tính nồng độ phần trăm (C%) của dung dịch thu được.",
      steps: [
        "Tính khối lượng dung dịch: m_dd = m_ct + m_dm = 20 + 180 = 200 (g).",
        "Áp dụng công thức nồng độ phần trăm: C% = (m_ct / m_dd) · 100% = (20 / 200) · 100% = 10%.",
      ],
      finalAnswer: "Nồng độ phần trăm của dung dịch là C% = 10%.",
    },
    faqs: [
      {
        q: "Khi nào một vật nổi lên, lơ lửng hay chìm xuống trong chất lỏng?",
        a: "So sánh lực đẩy Archimedes F_A với trọng lượng P (hoặc khối lượng riêng D_vật với D_lỏng): nếu F_A > P (D_vật < D_lỏng) thì vật nổi lên; F_A = P vật lơ lửng; F_A < P vật chìm xuống.",
      },
    ],
    driveResources: KHTN_DRIVE_CATALOG["8"].resources,
    huy990Guide: {
      title: "Tính số mol, C%, C_M và áp suất nhanh trên huy-990 PRO",
      modeName: "Hóa học KNTT & Vật lí",
      keys: ["MODE", "HÓA HỌC / VẬT LÍ", "Chọn Mol (24,79) hoặc Áp suất"],
      tip: "Kiểm tra khối lượng mol M trực tiếp trong chế độ Hóa KNTT của huy-990 PRO.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Ở điều kiện chuẩn (25°C, 1 bar), 0,5 mol khí Oxygen (O₂) chiếm thể tích là:",
      options: ["12,395 lít", "11,2 lít", "24,79 lít", "22,4 lít"],
      correctIndex: 0,
      explanation: "Theo GDPT 2018: V = n · 24,79 = 0,5 · 24,79 = 12,395 lít.",
      followUpPrompt:
        "Cho mình 2 bài tập tính toán theo phương trình hóa học kết hợp 1 bài lực đẩy Archimedes KHTN 8 KNTT.",
    },
  }),

  new SubjectTopicNode({
    id: "khtn-09-dinh-luat-ohm-kim-loai-di-truyen",
    subject: "Khoa học tự nhiên",
    grades: ["9"],
    title: "KHTN 9 KNTT: Định luật Ohm – Điện từ, Kim loại – Dãy hoạt động & Di truyền – Tiến hóa (NH 26–27)",
    summary:
      "Hệ thống hóa đầy đủ trọng tâm KHTN Lớp 9 theo PPCT 2026–2027: Điện trở & Định luật Ohm, Mạch nối tiếp – song song, Công suất điện & Cảm ứng điện từ, Tính chất kim loại & Dãy hoạt động hóa học, Nguyên phân – Giảm phân, NST giới tính, Đột biến & Tiến hóa.",
    keywords: [
      "khtn 9",
      "khoa hoc tu nhien 9",
      "dinh luat ohm",
      "doan mach noi tiep",
      "doan mach song song",
      "cam ung dien tu",
      "day hoat dong hoa hoc",
      "kim loai",
      "nguyen phan",
      "giam phan",
      "di truyen lien ket",
      "dot bien nhiem sac the",
    ],
    formulaHints: [
      "Định luật Ohm: I = U / R; Mạch nối tiếp: R_tđ = R₁ + R₂; Mạch song song: 1/R_tđ = 1/R₁ + 1/R₂",
      "Công suất & Điện năng: P = U·I = I²R = U²/R; W = P·t = U·I·t",
      "Dãy hoạt động hóa học kim loại: K, Na, Ca, Mg, Al, Zn, Fe, Pb, (H), Cu, Ag, Au",
      "Từ 1 tế bào (2n): Nguyên phân tạo 2 tế bào con (2n); Giảm phân tạo 4 giao tử (n)",
    ],
    pitfalls: [
      "Nhầm công thức điện trở tương đương của mạch song song: 1/R_tđ = 1/R₁ + 1/R₂ (quên nghịch đảo lại để ra R_tđ)",
      "Cho kim loại đứng sau (H) như Cu, Ag tác dụng với dung dịch HCl / H₂SO₄ loãng (thực tế không phản ứng)",
      "Nhầm kết quả số NST giữa nguyên phân (giữ nguyên 2n) và giảm phân (giảm một nửa còn n)",
    ],
    workedExample: {
      problem:
        "Cho hai điện trở R₁ = 6 Ω và R₂ = 12 Ω mắc song song vào hiệu điện thế U = 12 V. Tính điện trở tương đương R_tđ, cường độ dòng điện mạch chính I và công suất mạch P.",
      steps: [
        "Mắc song song: R_tđ = (R₁ · R₂) / (R₁ + R₂) = (6 · 12) / (6 + 12) = 72 / 18 = 4 (Ω).",
        "Cường độ dòng điện mạch chính: I = U / R_tđ = 12 / 4 = 3 (A).",
        "Công suất tiêu thụ toàn mạch: P = U · I = 12 · 3 = 36 (W).",
      ],
      finalAnswer: "R_tđ = 4 Ω; I = 3 A; P = 36 W.",
    },
    faqs: [
      {
        q: "Ý nghĩa thực tế của dãy hoạt động hóa học kim loại ở KHTN 9 là gì?",
        a: "Giúp dự đoán ngay kim loại nào đẩy được Hydrogen ra khỏi dung dịch acid (đứng trước H), kim loại nào tác dụng với nước ở nhiệt độ thường (K, Na, Ca) và kim loại mạnh hơn đẩy kim loại yếu hơn ra khỏi dung dịch muối (từ Mg trở đi).",
      },
    ],
    driveResources: KHTN_DRIVE_CATALOG["9"].resources,
    huy990Guide: {
      title: "Tính nhanh mạch điện song song & bài tập KHTN 9 trên huy-990 PRO",
      modeName: "Vật lí / Hóa học / Sinh học",
      keys: ["MODE", "VẬT LÍ", "Nhập R₁, R₂ song song (1/(1/6+1/12))", "="],
      tip: "Mẹo bấm nhanh R_tđ song song trên máy tính: nhập (6⁻¹ + 12⁻¹)⁻¹ rồi bấm =.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Hai điện trở R₁ = 6 Ω và R₂ = 12 Ω mắc song song có điện trở tương đương bằng:",
      options: ["4 Ω", "18 Ω", "9 Ω", "3 Ω"],
      correctIndex: 0,
      explanation: "R_tđ = (6 · 12) / (6 + 12) = 72 / 18 = 4 Ω.",
      followUpPrompt:
        "Cho mình 1 đề ôn tập tổng hợp KHTN 9 gồm 3 câu (1 câu mạch điện Định luật Ohm, 1 câu dãy hoạt động kim loại, 1 câu nguyên phân – giảm phân) kèm đáp án chi tiết.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ TOÁN THCS 8–9 TỪ KHO TOAN_THCS_SGK_SBT ====================
  new SubjectTopicNode({
    id: "math-08-ham-so-bac-nhat-thales",
    subject: "Toán học",
    grades: ["8", "9"],
    title: "Toán 8 KNTT: Hàm số bậc nhất y = ax + b & Định lí Thalès – Tam giác đồng dạng",
    summary:
      "Nắm vững hệ số góc đường thẳng y = ax + b (a ≠ 0), hai đường thẳng song song/cắt nhau, định lí Thalès thuận – đảo và 3 trường hợp đồng dạng của tam giác.",
    keywords: [
      "ham so bac nhat",
      "he so goc",
      "thales",
      "ta-let",
      "tam giac dong dang",
      "toan 8",
      "duong thang song song",
    ],
    formulaHints: [
      "Hai đường thẳng y = ax + b và y = a'x + b' song song khi a = a' và b ≠ b'; cắt nhau khi a ≠ a'",
      "Định lí Thalès: Nếu DE // BC (D ∈ AB, E ∈ AC) thì AD/AB = AE/AC = DE/BC",
      "3 trường hợp đồng dạng tam giác: (c.c.c), (c.g.c), (g.g)",
    ],
    pitfalls: [
      "Quên điều kiện a ≠ 0 khi bài toán hỏi tìm m để y = (m - 1)x + 2 là hàm số bậc nhất",
      "Viết sai thứ tự đỉnh tương ứng khi ký hiệu hai tam giác đồng dạng (△ABC ∽ △DEF)",
    ],
    sampleCasPrompt: "Giải phương trình 3x - 6 = 0",
    workedExample: {
      problem:
        "Cho tam giác ABC có AB = 6 cm, AC = 9 cm. Lấy điểm D trên AB sao cho AD = 2 cm, kẻ DE // BC (E ∈ AC). Tính độ dài AE.",
      steps: [
        "Vì DE // BC nên áp dụng định lí Thalès trong △ABC ta có: AD / AB = AE / AC.",
        "Thay số: 2 / 6 = AE / 9 ⇒ AE = (2 · 9) / 6 = 3 (cm).",
      ],
      finalAnswer: "AE = 3 cm.",
    },
    faqs: [
      {
        q: "Đường thẳng y = 2x - 3 có hệ số góc bằng bao nhiêu và cắt trục tung tại điểm nào?",
        a: "Hệ số góc a = 2 (> 0 nên góc tạo với trục Ox là góc nhọn) và cắt trục tung Oy tại điểm (0; -3).",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["8"].resources,
    huy990Guide: {
      title: "Vẽ đồ thị hàm số bậc nhất y = ax + b trên huy-990 PRO",
      modeName: "GRAPH 2D / TABLE",
      keys: ["MODE", "GRAPH 2D", "Nhập 2x - 3", "Xem giao điểm Ox, Oy"],
      tip: "Dùng chế độ GRAPH 2D để kiểm tra ngay độ dốc và giao điểm của hai đường thẳng.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Hai đường thẳng y = (m + 1)x + 2 và y = 3x - 5 song song với nhau khi giá trị của m là:",
      options: ["m = 2", "m = 3", "m = -2", "m = 4"],
      correctIndex: 0,
      explanation: "Hai đường thẳng song song khi a = a' và b ≠ b' ⇔ m + 1 = 3 (và 2 ≠ -5) ⇔ m = 2.",
      followUpPrompt:
        "Cho mình 2 bài tập Toán 8 KNTT về hàm số bậc nhất và ứng dụng định lí Thalès có lời giải chi tiết.",
    },
  }),

  new SubjectTopicNode({
    id: "math-09-duong-tron-he-thuc-luong",
    subject: "Toán học",
    grades: ["9"],
    title: "Toán 9 Ôn vào 10: Tỉ số lượng giác, Đường tròn, Tứ giác nội tiếp & Hình khối",
    summary:
      "Tổng ôn toàn diện Hình học Lớp 9 thi vào 10: Tỉ số lượng giác góc nhọn (sin, cos, tan, cot), tiếp tuyến đường tròn, góc nội tiếp, tứ giác nội tiếp và diện tích/thể tích Hình trụ – Nón – Cầu.",
    keywords: [
      "ti so luong giac",
      "duong tron",
      "tiep tuyen",
      "goc noi tiep",
      "tu giac noi tiep",
      "hinh tru",
      "hinh non",
      "hinh cau",
      "hinh hoc 9",
      "on thi vao 10",
    ],
    formulaHints: [
      "Tam giác vuông: sin α = Đối/Huyền; cos α = Kề/Huyền; tan α = Đối/Kề; sin²α + cos²α = 1",
      "Tứ giác nội tiếp: Tổng hai góc đối bằng 180° (hoặc hai đỉnh kề cùng nhìn 1 cạnh dưới góc bằng nhau)",
      "Thể tích: Hình trụ V = πR²h; Hình nón V = (1/3)πR²h; Hình cầu V = (4/3)πR³",
    ],
    pitfalls: [
      "Nhầm đường kính d với bán kính R (quên chia đôi R = d/2) khi tính thể tích trụ/nón/cầu",
      "Quên chứng minh góc vuông tại tiếp điểm khi dùng tính chất tiếp tuyến vuông góc với bán kính",
    ],
    workedExample: {
      problem:
        "Một lon nước hình trụ có bán kính đáy R = 3 cm và chiều cao h = 10 cm. Tính diện tích xung quanh và thể tích của lon nước (lấy π ≈ 3,14).",
      steps: [
        "Diện tích xung quanh hình trụ: S_xq = 2πRh = 2 · 3,14 · 3 · 10 = 188,4 (cm²).",
        "Thể tích hình trụ: V = πR²h = 3,14 · 3² · 10 = 282,6 (cm³).",
      ],
      finalAnswer: "S_xq ≈ 188,4 cm²; V ≈ 282,6 cm³.",
    },
    faqs: [
      {
        q: "Cách chứng minh nhanh nhất một tứ giác nội tiếp đường tròn trong đề thi vào 10 là gì?",
        a: "Phổ biến nhất (chiếm >80% đề thi) là chứng minh tổng hai góc đối bằng 180° (thường do có hai góc vuông 90° + 90° = 180°).",
      },
    ],
    driveResources: MATH_THCS_DRIVE_CATALOG["9"].resources,
    huy990Guide: {
      title: "Tính nhanh tỉ số lượng giác & hình khối (Trụ, Nón, Cầu) trên huy-990 PRO",
      modeName: "Hình học 2D/3D & Đo lường",
      keys: ["MODE", "HÌNH 2D/3D / ĐO LƯỜNG", "Chọn Hình trụ / Nón / Cầu", "Nhập R, h"],
      tip: "Kiểm tra biểu tượng DEG (Độ) trên màn hình máy tính khi tính sin, cos, tan của góc nhọn.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Thể tích của một hình nón có bán kính đáy R = 3 cm và chiều cao h = 4 cm là:",
      options: ["12π cm³", "36π cm³", "24π cm³", "16π cm³"],
      correctIndex: 0,
      explanation: "V = (1/3) · π · R² · h = (1/3) · π · 3² · 4 = 12π (cm³).",
      followUpPrompt:
        "Cho mình 1 bài toán thực tế về hình trụ/hình nón và 1 bài chứng minh tứ giác nội tiếp chuẩn đề thi vào lớp 10.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ TOÁN THPT 10–12 TỪ KHO TOAN_THPT_SGK_SBT ====================
  new SubjectTopicNode({
    id: "math-10-ham-so-bac-hai-he-thuc-luong",
    subject: "Toán học",
    grades: ["10"],
    title: "Toán 10 KNTT: Hàm số bậc hai, Dấu tam thức bậc hai & Hệ thức lượng tam giác",
    summary:
      "Khảo sát parabol y = ax² + bx + c, xét dấu tam thức bậc hai (quy tắc trong trái – ngoài cùng), giải bất phương trình bậc hai và vận dụng định lí Côsin – Sin – công thức Heron trong tam giác.",
    keywords: [
      "toan 10",
      "ham so bac hai",
      "parabol",
      "tam thuc bac hai",
      "bat phuong trinh bac hai",
      "dinh li cosin",
      "dinh li sin",
      "cong thuc heron",
      "he thuc luong tam giac",
    ],
    formulaHints: [
      "Đỉnh Parabol y = ax² + bx + c (a ≠ 0): I(-b/(2a); -Δ/(4a)); trục đối xứng x = -b/(2a)",
      "Tam thức f(x) = ax² + bx + c luôn cùng dấu với a (∀x ∈ ℝ) khi và chỉ khi Δ < 0",
      "Định lí Côsin: a² = b² + c² - 2bc·cos A; Định lí Sin: a/sin A = b/sin B = c/sin C = 2R",
    ],
    pitfalls: [
      "Quên xét trường hợp hệ số a = 0 khi bài toán tìm tham số m để f(x) > 0 với mọi x ∈ ℝ",
      "Lẫn lộn dấu ngoặc vuông [ ] (lấy dấu bằng) và ngoặc tròn ( ) khi kết luận tập nghiệm bất phương trình",
    ],
    sampleCasPrompt: "Giải phương trình x^2 - 5x + 6 = 0",
    workedExample: {
      problem: "Giải bất phương trình bậc hai: x² - 5x + 6 ≤ 0.",
      steps: [
        "Xét tam thức f(x) = x² - 5x + 6 có hệ số a = 1 > 0 và hai nghiệm x₁ = 2, x₂ = 3.",
        "Áp dụng quy tắc 'trong trái – ngoài cùng': f(x) ≤ 0 khi x nằm trong đoạn hai nghiệm [2; 3].",
      ],
      finalAnswer: "Tập nghiệm S = [2; 3].",
    },
    faqs: [
      {
        q: "Điều kiện để tam thức bậc hai ax² + bx + c > 0 với mọi x ∈ ℝ là gì?",
        a: "Cần đồng thời hai điều kiện: hệ số a > 0 và biệt thức Δ = b² - 4ac < 0 (nếu có chứa tham số m trước x² thì phải kiểm tra riêng trường hợp hệ số đó bằng 0).",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["10"].resources,
    huy990Guide: {
      title: "Giải bất phương trình bậc 2 & tìm đỉnh Parabol trên huy-990 PRO",
      modeName: "INEQ / EQN Bậc 2",
      keys: ["MODE", "EQN / GRAPH 2D", "Nhập a, b, c", "Xem nghiệm & đỉnh I(x; y)"],
      tip: "Chế độ GRAPH 2D vẽ ngay Parabol để bạn nhìn trực quan khoảng f(x) nằm trên hay dưới trục Ox.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Tập nghiệm của bất phương trình x² - 4x + 3 < 0 là:",
      options: ["(1; 3)", "[1; 3]", "(-∞; 1) ∪ (3; +∞)", "(1; 4)"],
      correctIndex: 0,
      explanation:
        "Tam thức x² - 4x + 3 có a = 1 > 0 và hai nghiệm x = 1, x = 3 ⇒ nhận giá trị âm trên khoảng (1; 3).",
      followUpPrompt:
        "Cho mình 2 bài tập Toán 10 KNTT về dấu tam thức bậc hai chứa tham số m và ứng dụng định lí Côsin đo khoảng cách thực tế.",
    },
  }),

  new SubjectTopicNode({
    id: "math-11-mu-logarit-day-so",
    subject: "Toán học",
    grades: ["11", "12"],
    title: "Toán 11 KNTT: Hàm số Mũ – Lôgarit & Cấp số cộng – Cấp số nhân",
    summary:
      "Hệ thống toàn bộ quy tắc lũy thừa – lôgarit, giải phương trình/bất phương trình mũ – lôgarit cơ bản và công thức số hạng tổng quát, tổng n số hạng đầu của cấp số cộng, cấp số nhân.",
    keywords: [
      "toan 11",
      "ham so mu",
      "logarit",
      "phuong trinh mu",
      "phuong trinh logarit",
      "cap so cong",
      "cap so nhan",
      "day so",
      "lai kep",
    ],
    formulaHints: [
      "log_a(b·c) = log_a(b) + log_a(c); log_a(b^α) = α·log_a(b) (0 < a ≠ 1; b, c > 0)",
      "Cấp số cộng: u_n = u₁ + (n - 1)d; S_n = n(u₁ + u_n) / 2",
      "Cấp số nhân: u_n = u₁ · q^(n - 1); S_n = u₁(1 - q^n) / (1 - q) (q ≠ 1)",
    ],
    pitfalls: [
      "Quên đặt điều kiện xác định f(x) > 0 cho biểu thức bên trong dấu log trước khi giải phương trình lôgarit",
      "Quên đảo chiều bất đẳng thức khi cơ số 0 < a < 1 trong bất phương trình mũ/lôgarit",
    ],
    workedExample: {
      problem: "Giải phương trình lôgarit: log₂(x - 1) = 3.",
      steps: [
        "Điều kiện xác định: x - 1 > 0 ⇔ x > 1.",
        "Biến đổi theo định nghĩa lôgarit: x - 1 = 2³ = 8 ⇔ x = 9 (thỏa mãn x > 1).",
      ],
      finalAnswer: "x = 9.",
    },
    faqs: [
      {
        q: "Khi giải bất phương trình log_a(f(x)) > b cần nhớ quy tắc nào để không sai chiều?",
        a: "Nếu cơ số a > 1 thì giữ nguyên chiều (f(x) > a^b); nếu 0 < a < 1 thì phải đảo chiều và giữ điều kiện dương (0 < f(x) < a^b).",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["11"].resources,
    huy990Guide: {
      title: "Tính nhanh log_a(b) & kiểm tra dãy số trên huy-990 PRO",
      modeName: "COMP / TABLE (log□, Σ)",
      keys: ["log□", "Nhập cơ số a và biểu thức b", "Hoặc dùng phím Σ tính tổng cấp số"],
      tip: "Với bài toán lãi kép T = A(1 + r)^n, dùng phím log để tìm nhanh số kỳ gửi n.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Cho cấp số cộng (u_n) có u₁ = 3 và công sai d = 4. Giá trị của u₅ bằng:",
      options: ["19", "23", "15", "20"],
      correctIndex: 0,
      explanation: "Áp dụng u_n = u₁ + (n - 1)d ⇒ u₅ = 3 + 4·4 = 19.",
      followUpPrompt:
        "Cho mình 2 bài tập Toán 11 KNTT: 1 bài bất phương trình lôgarit cơ số 1/2 và 1 bài toán thực tế lãi kép/cấp số nhân.",
    },
  }),

  new SubjectTopicNode({
    id: "math-12-xac-suat-co-dieu-kien-bayes",
    subject: "Toán học",
    grades: ["12"],
    title: "Toán 12 KNTT: Xác suất có điều kiện, Công thức Bayes & Mẫu số liệu ghép nhóm",
    summary:
      "Chuyên đề mới trọng tâm trong đề thi Tốt nghiệp THPT & ĐGNL từ năm 2026: Xác suất có điều kiện P(A|B), công thức xác suất toàn phần, công thức Bayes (sơ đồ hình cây) và các số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm.",
    keywords: [
      "toan 12",
      "xac suat co dieu kien",
      "cong thuc bayes",
      "xac suat toan phan",
      "so do hinh cay",
      "mau so lieu ghep nhom",
      "phuong sai",
      "do lech chuan",
      "khoang tu phan vi",
    ],
    formulaHints: [
      "Xác suất có điều kiện: P(A|B) = P(A ∩ B) / P(B) (với P(B) > 0)",
      "Xác suất toàn phần: P(B) = P(A)·P(B|A) + P(Ā)·P(B|Ā)",
      "Công thức Bayes: P(A|B) = [P(A)·P(B|A)] / P(B)",
    ],
    pitfalls: [
      "Đảo ngược P(A|B) với P(B|A) khi đọc đề bài toán xét nghiệm y khoa hoặc phân loại sản phẩm từ hai phân xưởng",
      "Lấy sai giá trị đại diện c_i (trung bình cộng hai đầu mút nhóm) khi tính số trung bình và phương sai mẫu ghép nhóm",
    ],
    workedExample: {
      problem:
        "Một hộp có 6 bi đỏ và 4 bi xanh. Lấy ngẫu nhiên lần lượt 2 viên bi không hoàn lại. Tính xác suất để viên thứ hai là bi đỏ biết rằng viên thứ nhất đã là bi đỏ.",
      steps: [
        "Gọi A là biến cố 'viên thứ nhất là bi đỏ', B là biến cố 'viên thứ hai là bi đỏ'.",
        "Sau khi lấy 1 viên bi đỏ đầu tiên không hoàn lại, trong hộp còn lại 9 viên bi, trong đó có 5 viên bi đỏ.",
        "Suy ra xác suất có điều kiện: P(B|A) = 5 / 9.",
      ],
      finalAnswer: "P(B|A) = 5/9.",
    },
    faqs: [
      {
        q: "Làm cách nào để không bao giờ nhầm công thức Bayes trong bài toán thực tế?",
        a: "Hãy vẽ ngay sơ đồ hình cây 2 tầng: Tầng 1 là các nguyên nhân (A và Ā), Tầng 2 là kết quả (B và B̄). Xác suất toàn phần P(B) bằng tổng tích các nhánh dẫn tới B, còn P(A|B) là tỉ số của nhánh A→B chia cho tổng P(B).",
      },
    ],
    driveResources: MATH_THPT_DRIVE_CATALOG["12"].resources,
    huy990Guide: {
      title: "Tính nhanh thống kê mẫu ghép nhóm & xác suất trên huy-990 PRO",
      modeName: "STAT (Thống kê 1 biến có tần số)",
      keys: ["MODE", "STAT", "Nhập giá trị đại diện c_i và tần số n_i", "Đọc x̄, σ, s²"],
      tip: "Nhập giá trị đại diện của từng nhóm vào cột X và tần số vào cột FREQ để lấy ngay số trung bình và độ lệch chuẩn.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Cho hai biến cố A, B có P(B) = 0,5 và P(A ∩ B) = 0,2. Xác suất có điều kiện P(A|B) bằng:",
      options: ["0,4", "0,1", "0,25", "0,7"],
      correctIndex: 0,
      explanation: "Áp dụng công thức P(A|B) = P(A ∩ B) / P(B) = 0,2 / 0,5 = 0,4.",
      followUpPrompt:
        "Cho mình 1 bài toán ứng dụng công thức Bayes (xét nghiệm y tế hoặc 2 phân xưởng sản xuất) chuẩn đề thi THPT 2026 kèm sơ đồ cây.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ VẬT LÍ THPT 10–12 TỪ KHO VAT_LI_THPT_SGK_SBT ====================
  new SubjectTopicNode({
    id: "phys-10-dong-luc-hoc-newton-nang-luong",
    subject: "Vật lí",
    grades: ["10"],
    title: "Vật lí 10 KNTT: Động học, 3 Định luật Newton, Công – Cơ năng & Bảo toàn Động lượng",
    summary:
      "Hệ thống hóa 4 mạch lõi Vật lí Lớp 10 thống nhất từ năm 2026: Chuyển động thẳng biến đổi đều – Rơi tự do – Ném ngang, 3 Định luật Newton & Hợp lực, Công – Công suất – Định luật bảo toàn Cơ năng, và Động lượng – Va chạm.",
    keywords: [
      "vat li 10",
      "dinh luat newton",
      "chuyen dong bien doi deu",
      "roi tu do",
      "nem ngang",
      "dong nang",
      "the nang",
      "bao toan co nang",
      "dong luong",
      "cong suat",
    ],
    formulaHints: [
      "Chuyển động biến đổi đều: v = v₀ + a·t; d = v₀·t + (1/2)a·t²; v² - v₀² = 2a·d",
      "Định luật II Newton: F⃗_hl = m·a⃗; Lực ma sát trượt: F_ms = μ·N",
      "Cơ năng & Động lượng: W = W_đ + W_t = (1/2)mv² + mgh; p⃗ = m·v⃗ (bảo toàn trong hệ kín)",
    ],
    pitfalls: [
      "Quên chọn chiều dương trước khi chiếu phương trình vectơ F⃗_hl = m·a⃗ nên sai dấu gia tốc hoặc lực ma sát",
      "Nhầm độ dịch chuyển d (đại lượng vectơ có dấu) với quãng đường s (luôn dương) khi vật đổi chiều chuyển động",
    ],
    workedExample: {
      problem:
        "Một vật khối lượng m = 2 kg đang đứng yên trên mặt phẳng ngang không ma sát chịu tác dụng của lực kéo ngang F = 6 N. Tính gia tốc của vật và quãng đường vật đi được sau t = 4 s.",
      steps: [
        "Áp dụng định luật II Newton theo phương ngang: a = F / m = 6 / 2 = 3 (m/s²).",
        "Vì vật bắt đầu từ trạng thái đứng yên (v₀ = 0), quãng đường sau 4 s là: s = (1/2)·a·t² = 0,5 · 3 · 4² = 24 (m).",
      ],
      finalAnswer: "a = 3 m/s² và s = 24 m.",
    },
    faqs: [
      {
        q: "Khi nào cơ năng của vật được bảo toàn?",
        a: "Cơ năng W = W_đ + W_t được bảo toàn khi vật chỉ chịu tác dụng của lực bảo toàn (như trọng lực, lực đàn hồi) và bỏ qua mọi lực cản, lực ma sát.",
      },
    ],
    driveResources: PHYSICS_THPT_DRIVE_CATALOG["10"].resources,
    huy990Guide: {
      title: "Giải nhanh phương trình động học & đổi đơn vị SI trên huy-990 PRO",
      modeName: "Vật lí & Hằng số SI (g = 9,8 m/s²)",
      keys: ["MODE", "VẬT LÍ", "Chọn hằng số g / Đổi km/h ↔ m/s", "="],
      tip: "Nhớ đổi vận tốc từ km/h sang m/s (chia 3,6) và khối lượng từ gam sang kg (chia 1000) trước khi tính động năng.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Một vật khối lượng 2 kg chuyển động với tốc độ 4 m/s. Động năng của vật bằng:",
      options: ["16 J", "8 J", "32 J", "4 J"],
      correctIndex: 0,
      explanation: "W_đ = (1/2)·m·v² = 0,5 · 2 · 4² = 16 (J).",
      followUpPrompt:
        "Cho mình 2 bài tập Vật lí 10 KNTT về Định luật II Newton trên mặt phẳng nghiêng và Bảo toàn cơ năng có lời giải từng bước.",
    },
  }),

  new SubjectTopicNode({
    id: "phys-11-dao-dong-song-dien-truong",
    subject: "Vật lí",
    grades: ["11", "12"],
    title: "Vật lí 11 KNTT: Dao động điều hòa, Sóng cơ – Giao thoa, Điện trường & Mạch điện",
    summary:
      "Trọn bộ kiến thức lõi Vật lí Lớp 11 thống nhất từ năm 2026: Dao động điều hòa & Năng lượng dao động, Sóng ngang/dọc – Giao thoa sóng ánh sáng (Young) – Sóng dừng, Định luật Coulomb – Điện trường – Tụ điện, và Nguồn điện – Định luật Ohm toàn mạch.",
    keywords: [
      "vat li 11",
      "dao dong dieu hoa",
      "con lac lo xo",
      "song co",
      "giao thoa song",
      "song dung",
      "thi nghiem young",
      "dinh luat coulomb",
      "dien truong",
      "tu dien",
      "suat dien dong",
    ],
    formulaHints: [
      "Dao động điều hòa: x = A·cos(ωt + φ); ω = 2π/T = 2πf; A² = x² + (v/ω)²",
      "Sóng & Giao thoa Young: λ = v·T = v/f; khoảng vân i = (λ·D)/a",
      "Điện trường & Toàn mạch: F = k·|q₁q₂|/(ε·r²); E = U/d; I = E / (R_N + r)",
    ],
    pitfalls: [
      "Nhầm tần số góc ω (rad/s) với tần số f (Hz) hoặc quên đổi đơn vị li độ x từ cm sang m khi tính cơ năng W = (1/2)mω²A²",
      "Đổi sai đơn vị bước sóng λ (μm = 10⁻⁶ m), khoảng cách khe a (mm = 10⁻³ m) trong công thức khoảng vân i = λD/a",
    ],
    workedExample: {
      problem:
        "Trong thí nghiệm Young về giao thoa ánh sáng, hai khe cách nhau a = 1 mm, màn quan sát cách mặt phẳng hai khe D = 2 m, ánh sáng đơn sắc có bước sóng λ = 0,6 μm. Tính khoảng vân giao thoa i.",
      steps: [
        "Đổi đơn vị chuẩn SI: a = 1 mm = 10⁻³ m; D = 2 m; λ = 0,6 μm = 0,6 · 10⁻⁶ m.",
        "Áp dụng công thức khoảng vân: i = (λ · D) / a = (0,6 · 10⁻⁶ · 2) / 10⁻³ = 1,2 · 10⁻³ (m) = 1,2 mm.",
      ],
      finalAnswer: "Khoảng vân i = 1,2 mm.",
    },
    faqs: [
      {
        q: "Mẹo tính nhanh khoảng vân i mà không cần đổi sang mét là gì?",
        a: "Khi λ tính bằng μm, D tính bằng m và a tính bằng mm thì công thức i = (λ · D) / a cho ra kết quả trực tiếp theo đơn vị mm!",
      },
    ],
    driveResources: PHYSICS_THPT_DRIVE_CATALOG["11"].resources,
    huy990Guide: {
      title: "Tính sóng giao thoa & dao động lượng giác trên huy-990 PRO",
      modeName: "RAD & Vật lí (Hằng số k, c)",
      keys: ["SHIFT", "SETUP → RAD", "MODE VẬT LÍ", "Nhập λ, D, a"],
      tip: "Trong bài toán pha dao động ωt + φ (chứa π), luôn để máy ở chế độ RAD.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Một nguồn điện có suất điện động E = 12 V, điện trở trong r = 1 Ω nối với mạch ngoài R = 5 Ω. Cường độ dòng điện trong mạch là:",
      options: ["2 A", "2,4 A", "12 A", "1,5 A"],
      correctIndex: 0,
      explanation: "Áp dụng định luật Ohm toàn mạch: I = E / (R + r) = 12 / (5 + 1) = 2 (A).",
      followUpPrompt:
        "Cho mình 2 bài tập Vật lí 11 KNTT: 1 bài viết phương trình dao động điều hòa và 1 bài giao thoa sóng dừng/Young có lời giải chi tiết.",
    },
  }),

  new SubjectTopicNode({
    id: "phys-12-nhiet-khi-tu-truong-hat-nhan",
    subject: "Vật lí",
    grades: ["12"],
    title: "Vật lí 12 KNTT: Vật lí nhiệt, Khí lí tưởng, Từ trường & Vật lí Hạt nhân",
    summary:
      "Trọn bộ 4 chương trọng tâm 100% cấu trúc đề thi Tốt nghiệp THPT từ năm 2026: Nội năng & Nhiệt dung riêng – Nhiệt nóng chảy/hóa hơi, Phương trình trạng thái khí lí tưởng pV = nRT, Từ trường – Lực từ – Cảm ứng điện từ (Faraday), và Năng lượng liên kết – Phóng xạ hạt nhân.",
    keywords: [
      "vat li 12",
      "vat li nhiet",
      "noi nang",
      "nhiet dung rieng",
      "nhiet nong chay",
      "khi li tuong",
      "boyle",
      "charles",
      "tu truong",
      "cam ung dien tu",
      "tu thong",
      "hat nhan",
      "phong xa",
      "chu ki ban ra",
    ],
    formulaHints: [
      "Vật lí nhiệt: ΔU = A + Q; Q = m·c·ΔT; Q_nc = λ·m; Q_hh = L·m; T(K) = t(°C) + 273",
      "Khí lí tưởng: p·V / T = hằng số; p·V = n·R·T (R = 8,31 J/(mol·K)); p = (1/3)μ·m·v̄²",
      "Từ trường & Hạt nhân: Φ = B·S·cos α; e_c = -ΔΦ/Δt; ΔE = Δm·c²; N(t) = N₀·2^(-t/T)",
    ],
    pitfalls: [
      "Quên đổi nhiệt độ từ độ C sang Kelvin (T = t + 273) khi áp dụng phương trình trạng thái khí lí tưởng pV/T = const",
      "Nhầm góc α trong công thức từ thông Φ = BScos α (α là góc giữa vectơ cảm ứng từ B⃗ và vectơ PHÁP TUYẾN n⃗ của mặt phẳng khung dây, không phải góc với mặt phẳng khung)",
    ],
    workedExample: {
      problem:
        "Một lượng khí lí tưởng ở nhiệt độ 27°C có thể tích 6 lít và áp suất 2 atm. Nén đẳng nhiệt lượng khí này để thể tích giảm còn 3 lít. Tính áp suất mới của khối khí.",
      steps: [
        "Vì quá trình là đẳng nhiệt (T = 27 + 273 = 300 K không đổi), áp dụng định luật Boyle: p₁·V₁ = p₂·V₂.",
        "Thay số: 2 · 6 = p₂ · 3 ⇒ p₂ = 12 / 3 = 4 (atm).",
      ],
      finalAnswer: "Áp suất mới p₂ = 4 atm.",
    },
    faqs: [
      {
        q: "Quy ước dấu của định luật I Nhiệt động lực học ΔU = A + Q trong SGK Vật lí 12 mới là gì?",
        a: "Q > 0: vật nhận nhiệt lượng; Q < 0: vật truyền nhiệt lượng; A > 0: vật nhận công; A < 0: vật thực hiện công.",
      },
    ],
    driveResources: PHYSICS_THPT_DRIVE_CATALOG["12"].resources,
    huy990Guide: {
      title: "Tính nhanh hằng số R, k_B, tốc độ ánh sáng c & phóng xạ trên huy-990 PRO",
      modeName: "Vật lí 12 (Hằng số khí & Hạt nhân)",
      keys: ["MODE", "VẬT LÍ", "Chọn R = 8,31 / u·c² = 931,5 MeV", "Tính toán"],
      tip: "Trong bài toán năng lượng liên kết hạt nhân, dùng ngay 1 u·c² ≈ 931,5 MeV để bấm cực nhanh.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Nhiệt lượng cần cung cấp để đun nóng 2 kg nước (c = 4200 J/(kg·K)) tăng thêm 10°C là:",
      options: ["84 kJ", "42 kJ", "8,4 kJ", "420 kJ"],
      correctIndex: 0,
      explanation: "Q = m·c·ΔT = 2 · 4200 · 10 = 84 000 J = 84 kJ.",
      followUpPrompt:
        "Cho mình 1 đề ôn 3 câu Vật lí 12 chuẩn cấu trúc THPT 2026 gồm: 1 câu Khí lí tưởng, 1 câu Từ thông – Cảm ứng điện từ và 1 câu Chu kì bán rã phóng xạ.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ HÓA HỌC THPT 10–12 TỪ KHO HOA_HOC_THPT_SGK_SBT ====================
  new SubjectTopicNode({
    id: "chem-10-nguyen-tu-lien-ket-enthalpy",
    subject: "Hóa học",
    grades: ["10"],
    title: "Hóa học 10 KNTT: Cấu tạo Nguyên tử, Liên kết hóa học, Oxi hóa – khử & Biến thiên Enthalpy",
    summary:
      "Trọn bộ kiến thức nền tảng Hóa học Lớp 10 thống nhất từ năm 2026: Cấu hình electron – Bảng tuần hoàn, Liên kết ion/cộng hóa trị/hydrogen, Cân bằng phản ứng oxi hóa – khử theo thăng bằng electron, Biến thiên Enthalpy (Δ_rH°_298), Tốc độ phản ứng và Nhóm Halogen.",
    keywords: [
      "hoa 10",
      "hoa hoc 10",
      "cau hinh electron",
      "lien ket hoa hoc",
      "oxi hoa khu",
      "thang bang electron",
      "enthalpy",
      "bien thien enthalpy",
      "toc do phan ung",
      "halogen",
    ],
    formulaHints: [
      "Biến thiên enthalpy theo nhiệt tạo thành: Δ_rH°_298 = ∑ Δ_fH°_298(sp) - ∑ Δ_fH°_298(cđ)",
      "Biến thiên enthalpy theo năng lượng liên kết: Δ_rH°_298 = ∑ E_b(cđ) - ∑ E_b(sp)",
      "Δ_rH°_298 < 0: phản ứng tỏa nhiệt; Δ_rH°_298 > 0: phản ứng thu nhiệt",
    ],
    pitfalls: [
      "Đảo ngược chiều trừ giữa 2 công thức enthalpy: theo nhiệt tạo thành là (Sản phẩm − Chất đầu), còn theo năng lượng liên kết E_b là (Chất đầu − Sản phẩm)",
      "Quên nhân hệ số tỉ lượng của phương trình hóa học vào từng giá trị Δ_fH°_298 hoặc E_b",
    ],
    workedExample: {
      problem:
        "Cho phản ứng nhiệt phân: CaCO₃(s) → CaO(s) + CO₂(g). Biết Δ_fH°_298 (kJ/mol) của CaCO₃, CaO, CO₂ lần lượt là -1207,6; -634,9; -393,5. Tính Δ_rH°_298 và cho biết phản ứng tỏa hay thu nhiệt.",
      steps: [
        "Áp dụng công thức: Δ_rH°_298 = Δ_fH°(CaO) + Δ_fH°(CO₂) - Δ_fH°(CaCO₃).",
        "Thay số: Δ_rH°_298 = (-634,9) + (-393,5) - (-1207,6) = +179,2 (kJ).",
        "Vì Δ_rH°_298 > 0 nên phản ứng nhiệt phân đá vôi là phản ứng thu nhiệt.",
      ],
      finalAnswer: "Δ_rH°_298 = +179,2 kJ (phản ứng thu nhiệt).",
    },
    faqs: [
      {
        q: "Quy tắc nhớ nhanh phản ứng oxi hóa – khử là gì?",
        a: "Ghi nhớ câu 'Khử cho – O nhận': Chất khử nhường electron (số oxi hóa tăng sau phản ứng), chất oxi hóa nhận electron (số oxi hóa giảm sau phản ứng).",
      },
    ],
    driveResources: CHEMISTRY_THPT_DRIVE_CATALOG["10"].resources,
    huy990Guide: {
      title: "Tra Bảng tuần hoàn, nguyên tử khối & tính Enthalpy trên huy-990 PRO",
      modeName: "Hóa học (Bảng tuần hoàn & Nguyên tử khối)",
      keys: ["MODE", "HÓA HỌC", "Tra Z, M của nguyên tố", "Tính Δ_rH°_298"],
      tip: "Nhớ để nguyên dấu âm trong ngoặc đơn khi bấm máy tính Δ_rH°_298 để tránh nhầm dấu trừ liên tiếp.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Một phản ứng hóa học có giá trị biến thiên enthalpy chuẩn Δ_rH°_298 = -890 kJ. Kết luận nào sau đây đúng?",
      options: [
        "Phản ứng tỏa nhiệt",
        "Phản ứng thu nhiệt",
        "Phản ứng không trao đổi nhiệt",
        "Phản ứng chỉ xảy ra khi đun nóng liên tục",
      ],
      correctIndex: 0,
      explanation: "Δ_rH°_298 < 0 chứng tỏ năng lượng của hệ giảm và nhiệt lượng được giải phóng ra môi trường (phản ứng tỏa nhiệt).",
      followUpPrompt:
        "Cho mình 2 bài tập Hóa học 10 KNTT: 1 bài cân bằng oxi hóa – khử bằng phương pháp thăng bằng electron và 1 bài tính Δ_rH°_298 theo năng lượng liên kết E_b.",
    },
  }),

  new SubjectTopicNode({
    id: "chem-11-can-bang-ph-huu-co-alcohol",
    subject: "Hóa học",
    grades: ["11", "12"],
    title: "Hóa học 11 KNTT: Cân bằng hóa học – pH – Chuẩn độ, Nitrogen – Sulfur & Hóa Hữu cơ",
    summary:
      "Hệ thống toàn diện Hóa học Lớp 11 thống nhất từ năm 2026: Hằng số cân bằng K_C & Chuyển dịch cân bằng (Le Chatelier), Thuyết Brønsted–Lowry & Tính pH – Chuẩn độ acid–base, Nitrogen – Ammonia – Sulfuric acid, và Đại cương Hữu cơ (phổ IR/MS) – Hydrocarbon – Alcohol – Phenol – Aldehyde – Carboxylic acid.",
    keywords: [
      "hoa 11",
      "hoa hoc 11",
      "can bang hoa hoc",
      "le chatelier",
      "tinh ph",
      "chuan do acid base",
      "bronsted lowry",
      "ammonia",
      "hydrocarbon",
      "alkane",
      "alkene",
      "alcohol",
      "carboxylic acid",
    ],
    formulaHints: [
      "pH = -log[H⁺]; pOH = -log[OH⁻]; pH + pOH = 14 (ở 25°C)",
      "Chuẩn độ acid mạnh bằng base mạnh (tỉ lệ 1:1): C_A · V_A = C_B · V_B",
      "Nguyên lí Le Chatelier: Khi tăng nhiệt độ cân bằng chuyển dịch theo chiều thu nhiệt (Δ_rH > 0); tăng áp suất chuyển dịch về phía ít mol khí hơn",
    ],
    pitfalls: [
      "Tính pH của dung dịch base (như NaOH, Ba(OH)₂) nhưng lấy thẳng -log[OH⁻] mà quên trừ đi từ 14 (pH = 14 - pOH)",
      "Quên nhân hệ số 2 khi tính [H⁺] từ H₂SO₄ hoặc [OH⁻] từ Ba(OH)₂",
    ],
    workedExample: {
      problem:
        "Tính giá trị pH của dung dịch NaOH có nồng độ 0,01 M ở 25°C.",
      steps: [
        "NaOH là base mạnh, phân li hoàn toàn: NaOH → Na⁺ + OH⁻ ⇒ [OH⁻] = 0,01 M = 10⁻² M.",
        "Tính pOH = -log(10⁻²) = 2.",
        "Suy ra pH = 14 - pOH = 14 - 2 = 12.",
      ],
      finalAnswer: "pH = 12.",
    },
    faqs: [
      {
        q: "Chất xúc tác có làm chuyển dịch cân bằng hóa học không?",
        a: "Không. Chất xúc tác chỉ làm tăng tốc độ phản ứng thuận và phản ứng nghịch như nhau, giúp hệ nhanh đạt trạng thái cân bằng hơn chứ không làm chuyển dịch cân bằng.",
      },
    ],
    driveResources: CHEMISTRY_THPT_DRIVE_CATALOG["11"].resources,
    huy990Guide: {
      title: "Tính nhanh logarit pH & nồng độ chuẩn độ trên huy-990 PRO",
      modeName: "COMP (log) & Hóa học",
      keys: ["-", "log", "Nhập nồng độ [H⁺]", "="],
      tip: "Với dung dịch base mạnh, bấm thẳng 14 + log([OH⁻]) để ra ngay giá trị pH trong 1 bước.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question: "Giá trị pH của dung dịch HCl có nồng độ 0,001 M là:",
      options: ["3", "11", "2", "4"],
      correctIndex: 0,
      explanation: "HCl là acid mạnh ⇒ [H⁺] = 0,001 = 10⁻³ M ⇒ pH = -log(10⁻³) = 3.",
      followUpPrompt:
        "Cho mình 2 bài tập Hóa học 11 KNTT: 1 bài chuẩn độ dung dịch NaOH bằng HCl và 1 bài gọi tên IUPAC + viết đồng phân của alkene/alcohol.",
    },
  }),

  new SubjectTopicNode({
    id: "chem-12-ester-amine-pin-dien-kim-loai",
    subject: "Hóa học",
    grades: ["12"],
    title: "Hóa học 12 KNTT: Ester – Carbohydrate – Amine – Polymer, Pin điện & Kim loại – Phức chất",
    summary:
      "Trọn bộ kiến thức trọng tâm 100% cấu trúc đề thi Tốt nghiệp THPT từ năm 2026: Ester – Lipid & Xà phòng hóa, Carbohydrate (Glucose, Saccharose, Tinh bột, Cellulose), Amine – Amino acid – Peptide – Protein, Polymer, Thế điện cực chuẩn – Pin điện hóa – Điện phân, và Đại cương Kim loại – Nguyên tố nhóm IA/IIA – Kim loại chuyển tiếp & Phức chất.",
    keywords: [
      "hoa 12",
      "hoa hoc 12",
      "ester",
      "xa phong hoa",
      "carbohydrate",
      "glucose",
      "amine",
      "amino acid",
      "peptide",
      "polymer",
      "pin dien hoa",
      "the dien cuc chuan",
      "dien phan",
      "phuc chat",
      "kim loai chuyen tiep",
    ],
    formulaHints: [
      "Ester no, đơn chức, mạch hở: C_nH_(2n)O₂ (n ≥ 2); RCOOR' + NaOH —(t°)→ RCOONa + R'OH",
      "Sức điện động chuẩn của pin Galvani: E°_pin = E°_cathode(+) - E°_anode(-) (quy tắc alpha)",
      "Điện phân (Faraday): n_e = (I · t) / F với F = 96 500 C/mol; m = (A · I · t) / (n · F)",
    ],
    pitfalls: [
      "Đổi ngược cực trong công thức E°_pin = E°(+) - E°(-) hoặc nhầm Anode (xảy ra oxi hóa) với Cathode (xảy ra khử)",
      "Quên tên IUPAC mới của các hợp chất hữu cơ (ví dụ: Ethyl acetate thay cho Etyl axetat; Aniline, Glycine, Alanine)",
    ],
    workedExample: {
      problem:
        "Cho thế điện cực chuẩn E°(Zn²⁺/Zn) = -0,762 V và E°(Cu²⁺/Cu) = +0,340 V. Xác định anode, cathode và tính sức điện động chuẩn E°_pin của pin điện hóa Zn–Cu.",
      steps: [
        "So sánh thế điện cực chuẩn: E°(Zn²⁺/Zn) < E°(Cu²⁺/Cu) ⇒ Cực âm (anode) là Zn, cực dương (cathode) là Cu.",
        "Tính sức điện động chuẩn: E°_pin = E°(Cu²⁺/Cu) - E°(Zn²⁺/Zn) = 0,340 - (-0,762) = 1,102 (V).",
      ],
      finalAnswer: "Anode: Zn; Cathode: Cu; E°_pin = 1,102 V.",
    },
    faqs: [
      {
        q: "Trong pin điện hóa và bình điện phân, cực Anode và Cathode giống hay khác nhau?",
        a: "Bản chất phản ứng GIỐNG NHAU hoàn toàn: Tại Anode luôn xảy ra quá trình oxi hóa (nhường e), tại Cathode luôn xảy ra quá trình khử (nhận e). Chỉ khác dấu điện cực: ở Pin điện Anode là cực âm (-), còn ở Điện phân Anode nối cực dương (+) nguồn điện.",
      },
    ],
    driveResources: CHEMISTRY_THPT_DRIVE_CATALOG["12"].resources,
    huy990Guide: {
      title: "Tính khối lượng điện phân Faraday & số mol Ester trên huy-990 PRO",
      modeName: "Hóa học (Hằng số Faraday F = 96500 & Mol)",
      keys: ["MODE", "HÓA HỌC", "Tra M của Ester / Kim loại", "Tính m = AIt/(nF)"],
      tip: "Trong công thức điện phân m = A·I·t / (n·96500), luôn đổi thời gian t từ phút hoặc giờ sang giây (s).",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Thủy phân hoàn toàn ethyl acetate (CH₃COOC₂H₅) trong dung dịch NaOH đun nóng thu được muối và alcohol nào?",
      options: [
        "CH₃COONa và C₂H₅OH",
        "C₂H₅COONa và CH₃OH",
        "CH₃COOH và C₂H₅OH",
        "HCOONa và C₂H₅OH",
      ],
      correctIndex: 0,
      explanation:
        "Phản ứng xà phòng hóa: CH₃COOC₂H₅ + NaOH —(t°)→ CH₃COONa (sodium acetate) + C₂H₅OH (ethanol).",
      followUpPrompt:
        "Cho mình 1 đề ôn 3 câu Hóa học 12 chuẩn đề THPT 2026 gồm: 1 câu Ester – Xà phòng hóa, 1 câu Amino acid – Peptide và 1 câu Pin điện hóa E°_pin.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ SINH HỌC THPT 10–12 TỪ KHO SINH_HOC_THPT_SGK_SBT ====================
  new SubjectTopicNode({
    id: "bio-10-te-bao-chu-ki-vi-sinh-vat",
    subject: "Sinh học",
    grades: ["10"],
    title: "Sinh học 10 KNTT: Cấu trúc Tế bào, Chuyển hóa năng lượng – Chu kì tế bào & Vi sinh vật – Virus",
    summary:
      "Hệ thống hóa 3 phần trọng tâm Sinh học Lớp 10 thống nhất từ năm 2026: Các phân tử sinh học (Carbohydrate, Lipid, Protein, DNA/RNA), Tế bào nhân sơ & nhân thực, Hô hấp tế bào – Quang hợp, Chu kì tế bào (Nguyên phân, Giảm phân), Công nghệ tế bào và Sinh học Vi sinh vật – Virus.",
    keywords: [
      "sinh 10",
      "sinh hoc 10",
      "te bao nhan so",
      "te bao nhan thuc",
      "chu ki te bao",
      "nguyen phan",
      "giam phan",
      "atp",
      "enzyme",
      "vi sinh vat",
      "virus",
    ],
    formulaHints: [
      "Nguyên phân k lần từ a tế bào (2n): Số tế bào con tạo thành = a · 2^k (vẫn giữ nguyên bộ NST 2n)",
      "Giảm phân từ 1 tế bào sinh dục chín (2n): Tạo ra 4 tế bào đơn bội (n) có hàm lượng DNA giảm một nửa",
      "Cấu trúc DNA (nguyên tắc bổ sung): A = T, G = C; Tổng số nucleotide N = 2A + 2G; Liên kết hydrogen H = 2A + 3G",
    ],
    pitfalls: [
      "Nhầm số NST ở kì sau nguyên phân (4n đơn, mỗi tế bào đang tách 2 cực) với kì giữa (2n kép xếp 1 hàng trên mặt phẳng xích đạo)",
      "Quên rằng Virus chưa có cấu tạo tế bào và sống kí sinh nội bào bắt buộc",
    ],
    workedExample: {
      problem:
        "Một tế bào sinh dưỡng có bộ nhiễm sắc thể lưỡng bội 2n = 8 thực hiện nguyên phân liên tiếp 4 lần. Tính số tế bào con tạo thành và tổng số NST trong các tế bào con.",
      steps: [
        "Số tế bào con tạo thành sau 4 lần nguyên phân: 2⁴ = 16 (tế bào).",
        "Mỗi tế bào con đều có bộ NST 2n = 8 ⇒ Tổng số NST trong các tế bào con là: 16 · 8 = 128 (NST).",
      ],
      finalAnswer: "16 tế bào con và tổng cộng 128 NST.",
    },
    faqs: [
      {
        q: "Sự khác biệt cốt lõi giữa tế bào nhân sơ và tế bào nhân thực là gì?",
        a: "Tế bào nhân sơ (vi khuẩn) chưa có màng nhân bao bọc vật chất di truyền và không có các bào quan có màng (ti thể, lục lạp, lưới nội chất); tế bào nhân thực có nhân hoàn chỉnh và hệ thống nội màng phức tạp.",
      },
    ],
    driveResources: BIOLOGY_THPT_DRIVE_CATALOG["10"].resources,
    huy990Guide: {
      title: "Tính nhanh số tế bào nguyên phân 2^k & liên kết DNA trên huy-990 PRO",
      modeName: "Sinh học (DNA / Nguyên phân)",
      keys: ["MODE", "SINH HỌC", "Nhập số lần phân bào k hoặc A, G", "="],
      tip: "Dùng chế độ Sinh học tích hợp trên huy-990 PRO để tính ngay chiều dài L, khối lượng M và số liên kết H của DNA.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Từ 3 tế bào sinh dưỡng thực hiện nguyên phân liên tiếp 3 lần sẽ tạo ra bao nhiêu tế bào con?",
      options: ["24 tế bào", "9 tế bào", "18 tế bào", "27 tế bào"],
      correctIndex: 0,
      explanation: "Số tế bào con tạo thành = a · 2^k = 3 · 2³ = 3 · 8 = 24 (tế bào).",
      followUpPrompt:
        "Cho mình bảng so sánh chi tiết Nguyên phân và Giảm phân kèm 2 bài tập tính toán Sinh học 10 KNTT.",
    },
  }),

  new SubjectTopicNode({
    id: "bio-11-trao-doi-chat-quang-hop-mien-dich",
    subject: "Sinh học",
    grades: ["11", "12"],
    title: "Sinh học 11 KNTT: Trao đổi chất – Quang hợp – Hô hấp, Tuần hoàn – Miễn dịch & Cảm ứng – Sinh sản",
    summary:
      "Trọn bộ kiến thức Sinh học cơ thể Lớp 11 thống nhất từ năm 2026: Trao đổi nước & khoáng ở thực vật, Quang hợp (C3, C4, CAM) & Hô hấp thực vật, Tiêu hóa – Hô hấp – Tuần hoàn – Miễn dịch ở động vật, Cảm ứng (Xináp, Cung phản xạ), Sinh trưởng – Phát triển và Sinh sản ở sinh vật.",
    keywords: [
      "sinh 11",
      "sinh hoc 11",
      "quang hop c3 c4 cam",
      "ho hap thuc vat",
      "tuan hoan mau",
      "mien dich",
      "vac xin",
      "cam ung dong vat",
      "xinap",
      "hormone thuc vat",
      "sinh san",
    ],
    formulaHints: [
      "Quang hợp: 6CO₂ + 12H₂O —(Ánh sáng, Diệp lục)→ C₆H₁₂O₆ + 6O₂ + 6H₂O (O₂ sinh ra có nguồn gốc từ H₂O)",
      "Thực vật C4 & CAM: Cố định CO₂ đầu tiên tạo hợp chất 4 carbon (OAA) nhờ enzyme PEP-carboxylase — không có hô hấp sáng",
      "Miễn dịch ở người: Miễn dịch không đặc hiệu (hàng rào da, đại thực bào) & Miễn dịch đặc hiệu (tế bào lympho B sinh kháng thể và lympho T)",
    ],
    pitfalls: [
      "Nhầm nguồn gốc khí O₂ tạo ra trong quang hợp đến từ CO₂ (thực tế O₂ sinh ra từ quá trình quang phân li nước H₂O ở pha sáng)",
      "Nhầm đặc điểm phân tách thời gian cố định CO₂ ở thực vật CAM (đêm cố định CO₂, ngày chu trình Calvin) với phân tách không gian ở thực vật C4",
    ],
    workedExample: {
      problem:
        "Phân biệt nhanh pha sáng và pha tối (chu trình Calvin) của quang hợp về nơi diễn ra, nguyên liệu đầu vào và sản phẩm chính.",
      steps: [
        "Pha sáng: Diễn ra tại màng thylakoid của lục lạp; dùng ánh sáng, H₂O, NADP⁺, ADP → tạo ra O₂, ATP và NADPH.",
        "Pha tối (chu trình Calvin): Diễn ra tại chất nền (stroma) của lục lạp; dùng CO₂ cùng ATP và NADPH từ pha sáng → tạo ra đường (G3P → Glucose).",
      ],
      finalAnswer:
        "Pha sáng (thylakoid): H₂O → O₂ + ATP + NADPH; Pha tối (stroma): CO₂ + ATP + NADPH → Chất hữu cơ.",
    },
    faqs: [
      {
        q: "Tại sao tiêm vaccine giúp cơ thể phòng ngừa bệnh truyền nhiễm hiệu quả?",
        a: "Vaccine chứa kháng nguyên đã làm suy yếu hoặc bất hoạt, kích thích hệ miễn dịch đặc hiệu tạo ra tế bào nhớ (lympho B và T nhớ). Khi mầm bệnh thật xâm nhập, cơ thể tạo đáp ứng miễn dịch thứ phát nhanh và mạnh gấp nhiều lần.",
      },
    ],
    driveResources: BIOLOGY_THPT_DRIVE_CATALOG["11"].resources,
    quiz: {
      question:
        "Trong quang hợp ở thực vật, khí O₂ được giải phóng có nguồn gốc trực tiếp từ phân tử nào?",
      options: ["H₂O", "CO₂", "C₆H₁₂O₆", "ATP"],
      correctIndex: 0,
      explanation:
        "Khí O₂ được tạo ra từ quá trình quang phân li nước (H₂O) diễn ra ở pha sáng trên màng thylakoid.",
      followUpPrompt:
        "So sánh giúp mình quang hợp ở thực vật C3, C4, CAM và cho 2 câu trắc nghiệm Sinh học 11 KNTT về hệ tuần hoàn – miễn dịch.",
    },
  }),

  new SubjectTopicNode({
    id: "bio-12-di-truyen-mendel-tien-hoa-sinh-thai",
    subject: "Sinh học",
    grades: ["12"],
    title: "Sinh học 12 KNTT: Di truyền phân tử, Quy luật Mendel – Quần thể, Tiến hóa & Sinh thái học",
    summary:
      "Trọn bộ kiến thức trọng tâm 100% cấu trúc đề thi Tốt nghiệp THPT từ năm 2026: Cơ chế tái bản DNA – Phiên mã – Dịch mã – Điều hòa Operon lac, Đột biến gene & NST, Quy luật di truyền Mendel – Tương tác – Liên kết/Hoán vị gene – Phả hệ, Di truyền quần thể (Hardy–Weinberg), Tiến hóa hiện đại và Sinh thái học.",
    keywords: [
      "sinh 12",
      "sinh hoc 12",
      "tai ban dna",
      "phien ma",
      "dich ma",
      "operon lac",
      "dot bien gene",
      "quy luat mendel",
      "hoan vi gene",
      "pha he",
      "hardy weinberg",
      "tien hoa",
      "sinh thai hoc",
      "chuoi thuc an",
    ],
    formulaHints: [
      "Cấu trúc gene: L = (N/2)·3,4 Å; Số bộ ba mã hóa axit amin (codon) = N/6 - 1; Liên kết H = 2A + 3G",
      "Quần thể cân bằng Hardy–Weinberg: p² AA + 2pq Aa + q² aa = 1 (với p + q = 1)",
      "Hoán vị gene (tần số f ≤ 50%): Giao tử hoán vị mỗi loại = f/2; Giao tử liên kết mỗi loại = (1 - f)/2",
    ],
    pitfalls: [
      "Quên trừ bộ ba kết thúc (UAA, UAG, UGA) khi tính số amino acid của chuỗi polypeptide hoàn chỉnh (bằng N/6 - 2 nếu trừ cả Met mở đầu)",
      "Áp dụng công thức quần thể cân bằng Hardy–Weinberg khi quần thể đang tự thụ phấn (tự phối làm giảm dị hợp Aa đi 1/2 sau mỗi thế hệ, KHÔNG cân bằng)",
    ],
    workedExample: {
      problem:
        "Một quần thể thực vật ngẫu phối đang ở trạng thái cân bằng di truyền Hardy–Weinberg có tỉ lệ kiểu hình hoa trắng (aa) chiếm 16%. Tính tần số allele a, A và tỉ lệ kiểu gene dị hợp Aa.",
      steps: [
        "Vì quần thể cân bằng di truyền nên q²(aa) = 0,16 ⇒ Tần số allele lặn q(a) = √0,16 = 0,4.",
        "Tần số allele trội p(A) = 1 - q = 1 - 0,4 = 0,6.",
        "Tỉ lệ kiểu gene dị hợp Aa = 2·p·q = 2 · 0,6 · 0,4 = 0,48 (tức 48%).",
      ],
      finalAnswer: "q(a) = 0,4; p(A) = 0,6; tỉ lệ Aa = 48%.",
    },
    faqs: [
      {
        q: "Khi nào cần biết một gene nằm trên NST thường hay NST giới tính X khi giải bài tập phả hệ?",
        a: "Nếu bố mẹ bình thường sinh con gái bị bệnh thì chắc chắn do gene lặn trên NST thường; nếu bệnh di truyền chéo (ông ngoại bệnh → mẹ bình thường → cháu trai bệnh) thì ưu tiên kiểm tra gene lặn trên vùng không tương đồng của NST X.",
      },
    ],
    driveResources: BIOLOGY_THPT_DRIVE_CATALOG["12"].resources,
    huy990Guide: {
      title: "Tính nhanh thông số DNA, RNA & tần số Hardy–Weinberg trên huy-990 PRO",
      modeName: "Sinh học (DNA / Di truyền quần thể)",
      keys: ["MODE", "SINH HỌC", "Nhập N / L / A, G hoặc q²", "="],
      tip: "Kiểm tra nhanh quần thể cân bằng: nếu √(AA) + √(aa) = 1 thì quần thể đạt cân bằng Hardy–Weinberg.",
      calculatorHref: "/calculator",
    },
    quiz: {
      question:
        "Một quần thể ngẫu phối cân bằng Hardy–Weinberg có tần số allele lặn q(a) = 0,3. Tỉ lệ kiểu gene dị hợp Aa trong quần thể là:",
      options: ["0,42 (42%)", "0,49 (49%)", "0,09 (9%)", "0,21 (21%)"],
      correctIndex: 0,
      explanation: "p(A) = 1 - 0,3 = 0,7 ⇒ Tỉ lệ kiểu gene dị hợp Aa = 2·p·q = 2 · 0,7 · 0,3 = 0,42 (42%).",
      followUpPrompt:
        "Cho mình 1 đề ôn 3 câu Sinh học 12 chuẩn cấu trúc THPT 2026 gồm: 1 câu Operon lac / Dịch mã, 1 câu Hoán vị gene và 1 câu Di truyền quần thể – Phả hệ.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ NGỮ VĂN THCS 6–9 TỪ KHO NGU_VAN_THCS_SGK_SBT ====================
  new SubjectTopicNode({
    id: "lit-06-truyen-tu-tu-ke-trai-nghiem",
    subject: "Ngữ văn",
    grades: ["6"],
    title: "Ngữ văn 6 KNTT: Truyện đồng thoại – Truyền thuyết – Cổ tích, Biện pháp tu từ & Kể lại trải nghiệm",
    summary:
      "Hệ thống hóa kiến thức Ngữ văn Lớp 6 theo SGK thống nhất: Nhận diện cốt truyện, nhân vật, ngôi kể (ngôi thứ nhất & thứ ba), cụm danh từ – cụm động từ, các biện pháp tu từ (So sánh, Nhân hóa, Ẩn dụ, Hoán dụ) và dàn ý viết bài văn kể lại một trải nghiệm đáng nhớ.",
    keywords: [
      "ngu van 6",
      "van 6",
      "truyen dong thoai",
      "truyen thuyet",
      "co tich",
      "bien phap tu tu",
      "so sanh",
      "nhan hoa",
      "an du",
      "hoan du",
      "ke lai trai nghiem",
    ],
    formulaHints: [
      "Phân biệt nhanh: Ẩn dụ dựa trên quan hệ TƯƠNG ĐỒNG (giống nhau); Hoán dụ dựa trên quan hệ TƯƠNG CẬN (gần gũi, đi liền nhau)",
      "Công thức trả lời tác dụng biện pháp tu từ: (1) Gọi tên + chỉ rõ từ ngữ → (2) Về nghệ thuật (sinh động, gợi hình, gợi cảm) → (3) Về nội dung (nhấn mạnh điều gì, bộc lộ cảm xúc gì)",
      "Dàn ý kể trải nghiệm: Dùng ngôi kể thứ nhất ('tôi'), trình bày theo trình tự thời gian và nêu rõ bài học/cảm xúc đọng lại",
    ],
    pitfalls: [
      "Chỉ gọi tên biện pháp tu từ mà quên trích dẫn từ ngữ thể hiện trong văn bản và quên nêu tác dụng cụ thể về nội dung",
      "Lẫn lộn giữa Ẩn dụ (tương đồng) và Hoán dụ (lấy bộ phận chỉ toàn thể, dấu hiệu chỉ sự vật)",
    ],
    workedExample: {
      problem:
        "Chỉ ra và nêu tác dụng của biện pháp tu từ trong câu văn: 'Những giọt sương sớm long lanh như những viên ngọc nhỏ đọng trên lá cỏ.'",
      steps: [
        "Gọi tên & chỉ rõ dấu hiệu: Biện pháp tu từ So sánh ('những giọt sương sớm' được so sánh với 'những viên ngọc nhỏ' qua từ so sánh 'như').",
        "Tác dụng nghệ thuật: Giúp câu văn thêm giàu hình ảnh, sinh động và tăng sức gợi tả.",
        "Tác dụng nội dung: Làm nổi bật vẻ đẹp trong trẻo, tinh khôi, lấp lánh của thiên nhiên buổi sớm mai và thể hiện tình yêu thiên nhiên của người viết.",
      ],
      finalAnswer: "Biện pháp So sánh — gợi tả vẻ đẹp trong sáng, quý giá của giọt sương sớm.",
    },
    faqs: [
      {
        q: "Làm sao phân biệt nhanh Truyền thuyết và Truyện cổ tích ở Ngữ văn 6?",
        a: "Truyền thuyết gắn với các nhân vật, sự kiện lịch sử có thật của dân tộc (như Thánh Gióng, Sơn Tinh – Thủy Tinh); còn Truyện cổ tích kể về số phận con người bình thường trong xã hội (người mồ côi, người em út, người dũng sĩ) thể hiện ước mơ công bằng.",
      },
    ],
    driveResources: LITERATURE_THCS_DRIVE_CATALOG["6"].resources,
    quiz: {
      question:
        "Trong câu thơ 'Áo chàm đưa buổi phân li / Cầm tay nhau biết nói gì hôm nay', hình ảnh 'Áo chàm' sử dụng biện pháp tu từ nào?",
      options: ["Hoán dụ", "So sánh", "Nhân hóa", "Điệp ngữ"],
      correctIndex: 0,
      explanation:
        "'Áo chàm' là trang phục đặc trưng dùng để chỉ đồng bào Việt Bắc (lấy dấu hiệu của sự vật để gọi sự vật) ⇒ Hoán dụ.",
      followUpPrompt:
        "Lập giúp mình dàn ý chi tiết bài văn kể lại một trải nghiệm đáng nhớ với gia đình (Ngữ văn 6 KNTT).",
    },
  }),

  new SubjectTopicNode({
    id: "lit-07-tho-4-5-chu-phan-tich-nhan-vat",
    subject: "Ngữ văn",
    grades: ["7"],
    title: "Ngữ văn 7 KNTT: Thơ 4 chữ – 5 chữ, Ngụ ngôn – Khoa học viễn tưởng & Phân tích đặc điểm nhân vật",
    summary:
      "Nắm chắc thể thơ bốn chữ – năm chữ (vần chân, vần lưng, ngắt nhịp), đặc trưng truyện ngụ ngôn – tục ngữ – truyện khoa học viễn tưởng, kiến thức Tiếng Việt (Phó từ, Số từ, Mở rộng thành phần câu bằng cụm từ, Liên kết đoạn văn) và cách viết bài phân tích đặc điểm nhân vật.",
    keywords: [
      "ngu van 7",
      "van 7",
      "tho bon chu",
      "tho nam chu",
      "truyen ngu ngon",
      "khoa hoc vien tuong",
      "pho tu",
      "so tu",
      "phan tich nhan vat",
      "bieu cam",
    ],
    formulaHints: [
      "Mở rộng thành phần chính (CN/VN) bằng cụm danh từ, cụm động từ, cụm tính từ giúp câu văn cụ thể, sinh động và giàu thông tin hơn",
      "Phân tích đặc điểm nhân vật: Nêu khái quát nhân vật → Chứng minh từng phẩm chất qua ngoại hình, lời nói, hành động, tâm trạng → Đánh giá nghệ thuật xây dựng nhân vật",
      "Phó từ đi kèm động từ/tính từ để bổ sung ý nghĩa về thời gian (đã, đang, sẽ), mức độ (rất, lắm), phủ định (không, chưa)...",
    ],
    pitfalls: [
      "Khi viết bài phân tích đặc điểm nhân vật lại sa vào kể lể lại toàn bộ cốt truyện mà không chốt thành từng luận điểm phẩm chất",
      "Nhầm Số từ (chỉ số lượng chính xác đứng trước danh từ, VD: 'ba quyển sách') với Danh từ chỉ đơn vị hoặc Lượng từ ('những', 'các')",
    ],
    workedExample: {
      problem:
        "Xác định phó từ trong câu: 'Em bé đang chăm chú đọc cuốn sách rất hay.' và nêu ý nghĩa bổ sung của chúng.",
      steps: [
        "Phó từ 'đang' đứng trước động từ 'chăm chú đọc' → bổ sung ý nghĩa chỉ thời gian (hành động đang diễn ra).",
        "Phó từ 'rất' đứng trước tính từ 'hay' → bổ sung ý nghĩa chỉ mức độ.",
      ],
      finalAnswer: "Hai phó từ: 'đang' (chỉ thời gian) và 'rất' (chỉ mức độ).",
    },
    faqs: [
      {
        q: "Làm thế nào viết mở bài hay cho bài phân tích một nhân vật văn học Lớp 7?",
        a: "Gồm 3 ý ngắn gọn: (1) Giới thiệu tác phẩm và tác giả, (2) Giới thiệu tên nhân vật cần phân tích, (3) Nêu khái quát ấn tượng/đặc điểm nổi bật nhất của nhân vật đó.",
      },
    ],
    driveResources: LITERATURE_THCS_DRIVE_CATALOG["7"].resources,
    quiz: {
      question:
        "Trong câu 'Cả lớp đã hoàn thành bài tập nhóm rất sớm', các phó từ là:",
      options: ["đã, rất", "cả, lớp", "hoàn thành, sớm", "bài tập, nhóm"],
      correctIndex: 0,
      explanation:
        "'đã' là phó từ chỉ thời gian (đi kèm động từ 'hoàn thành'); 'rất' là phó từ chỉ mức độ (đi kèm tính từ 'sớm').",
      followUpPrompt:
        "Hướng dẫn mình cách lập dàn ý bài văn phân tích một đặc điểm nổi bật của nhân vật văn học (Ngữ văn 7 KNTT).",
    },
  }),

  new SubjectTopicNode({
    id: "lit-08-tho-duong-luat-nghi-luan-xa-hoi",
    subject: "Ngữ văn",
    grades: ["8"],
    title: "Ngữ văn 8 KNTT: Thơ Đường luật, Truyện lịch sử – Hài kịch, Trợ từ – Đảo ngữ & Nghị luận xã hội",
    summary:
      "Tổng hợp trọng tâm Ngữ văn Lớp 8 theo SGK thống nhất: Luật bằng trắc – niêm – đối của Thơ thất ngôn bát cú & tứ tuyệt Đường luật, Truyện lịch sử & Hài kịch, Biện pháp tu từ Đảo ngữ – Câu hỏi tu từ, Thành phần biệt lập, và kỹ năng viết bài văn Nghị luận về một vấn đề đời sống.",
    keywords: [
      "ngu van 8",
      "van 8",
      "tho duong luat",
      "that ngon bat cu",
      "tu tuyet",
      "truyen lich su",
      "hai kich",
      "dao ngu",
      "cau hoi tu tu",
      "tro tu",
      "than tu",
      "nghi luan xa hoi",
    ],
    formulaHints: [
      "Bố cục Thơ thất ngôn bát cú Đường luật (8 câu × 7 chữ): Đề (câu 1–2) → Thực (câu 3–4, đối nhau) → Luận (câu 5–6, đối nhau) → Kết (câu 7–8)",
      "4 thành phần biệt lập trong câu: Tình thái (chắc hẳn, có lẽ), Cảm thán (ôi, trời ơi), Gọi – đáp (thưa, vâng), Chêm xen (đặt trong ngoặc đơn hoặc gạch ngang)",
      "Biện pháp Đảo ngữ: Thay đổi trật tự cú pháp thông thường (đưa vị ngữ/tính từ lên đầu câu) nhằm nhấn mạnh hình ảnh, cảm xúc",
    ],
    pitfalls: [
      "Quên phân biệt giữa câu hỏi tu từ (dùng hình thức nghi vấn để khẳng định/bộc lộ cảm xúc, không nhằm tìm câu trả lời) với câu hỏi thông thường",
      "Viết bài nghị luận xã hội thiếu dẫn chứng thực tế tiêu biểu hoặc không có phần phản đề/bài học hành động",
    ],
    workedExample: {
      problem:
        "Xác định biện pháp tu từ cú pháp trong hai câu thơ của Bà Huyện Thanh Quan: 'Lom khom dưới núi, tiều vài chú / Lác đác bên sông, chợ mấy nhà.'",
      steps: [
        "Gọi tên biện pháp: Đảo ngữ (đưa từ láy vị ngữ 'Lom khom', 'Lác đác' lên đầu câu trước chủ ngữ 'tiều vài chú', 'chợ mấy nhà') kết hợp nghệ thuật Đối giữa hai câu Thực.",
        "Tác dụng: Nhấn mạnh sự nhỏ bé, thưa thớt, tiêu điều của con người và cảnh vật trước không gian mênh mông của Đèo Ngang, gợi nỗi buồn man mác.",
      ],
      finalAnswer: "Biện pháp Đảo ngữ kết hợp phép Đối.",
    },
    faqs: [
      {
        q: "Cách nhận biết nhanh thơ thất ngôn bát cú Đường luật trong bài đọc hiểu là gì?",
        a: "Đếm đúng 8 dòng thơ, mỗi dòng 7 tiếng, gieo một vần (độc vận) ở cuối các câu 1, 2, 4, 6, 8 và có phép đối chặt chẽ ở cặp câu 3–4 và cặp câu 5–6.",
      },
    ],
    driveResources: LITERATURE_THCS_DRIVE_CATALOG["8"].resources,
    quiz: {
      question:
        "Trong câu 'Bác ấy — người hàng xóm tốt bụng của gia đình tôi — vừa chuyển đi nơi khác', phần đặt giữa hai dấu gạch ngang là thành phần biệt lập nào?",
      options: ["Thành phần chêm xen (phụ chú)", "Thành phần tình thái", "Thành phần cảm thán", "Thành phần gọi – đáp"],
      correctIndex: 0,
      explanation:
        "Cụm 'người hàng xóm tốt bụng của gia đình tôi' bổ sung thông tin giải thích rõ hơn cho chủ ngữ 'Bác ấy' ⇒ Thành phần chêm xen (phụ chú).",
      followUpPrompt:
        "Hướng dẫn mình cấu trúc viết bài văn nghị luận về một vấn đề của đời sống (Ngữ văn 8 KNTT) có dẫn chứng thực tế hay.",
    },
  }),

  new SubjectTopicNode({
    id: "lit-09-on-vao-10-doc-hieu-nghi-luan",
    subject: "Ngữ văn",
    grades: ["9"],
    title: "Ngữ văn 9 Ôn thi vào 10: Đọc hiểu văn bản ngoài SGK, Tiếng Việt & Viết Nghị luận Văn học – Xã hội",
    summary:
      "Cẩm nang thực chiến thi vào lớp 10 theo cấu trúc đề mới (ngữ liệu hoàn toàn ngoài SGK): Nhận diện Thơ song thất lục bát – Truyện truyền kì – Truyện thơ Nôm – Bi kịch, Biện pháp chơi chữ – Điệp thanh – Điệp vần, Cách dẫn trực tiếp/gián tiếp, và khung viết đoạn/bài Nghị luận Văn học & Nghị luận Xã hội đạt 8,5+.",
    keywords: [
      "ngu van 9",
      "van 9",
      "on thi vao 10",
      "doc hieu ngoai sgk",
      "song that luc bat",
      "truyen tho nom",
      "truyen truyen ki",
      "dan truc tiep",
      "dan gian tiep",
      "nghi luan van hoc",
      "nghi luan xa hoi",
    ],
    formulaHints: [
      "Thơ song thất lục bát: Cứ 1 khổ 4 câu gồm 2 câu 7 chữ (song thất) + 1 câu 6 chữ (lục) + 1 câu 8 chữ (bát), giàu chất trữ tình ai oán",
      "Cách dẫn trực tiếp: Nhắc lại nguyên văn lời nói/ý nghĩ, đặt trong dấu ngoặc kép (\"...\"); Cách dẫn gián tiếp: Thuật lại có điều chỉnh ngôi/từ ngữ, KHÔNG dùng ngoặc kép",
      "Khung đoạn văn Nghị luận xã hội 200 chữ: Mở đoạn (nêu vấn đề) → Giải thích ngắn → Bàn luận (tại sao? biểu hiện?) → Dẫn chứng thực tế → Mở rộng/Phản đề → Bài học nhận thức & hành động",
    ],
    pitfalls: [
      "Viết đoạn văn 200 chữ nhưng lại xuống dòng tách thành nhiều đoạn (bị trừ điểm hình thức đoạn văn)",
      "Phân tích thơ ngoài SGK chỉ diễn xuôi lại nội dung bài thơ mà quên bám vào từ ngữ đặc sắc, hình ảnh, nhịp điệu và biện pháp tu từ",
    ],
    workedExample: {
      problem:
        "Chuyển câu có lời dẫn trực tiếp sau sang cách dẫn gián tiếp: Cô giáo dặn chúng em: \"Các em nhớ đọc kĩ đề trước khi làm bài.\"",
      steps: [
        "Bỏ dấu hai chấm và dấu ngoặc kép.",
        "Điều chỉnh đại từ xưng hô cho phù hợp ('Các em' → 'chúng em') và dùng từ kết nối 'rằng' (hoặc bỏ nếu tự nhiên).",
      ],
      finalAnswer: "Cô giáo dặn chúng em rằng phải nhớ đọc kĩ đề trước khi làm bài.",
    },
    faqs: [
      {
        q: "Thi vào 10 dùng ngữ liệu ngoài SGK thì cần ôn theo chiến thuật nào để đạt điểm cao?",
        a: "Không học thuộc văn mẫu. Hãy nắm chắc 3 trụ cột: (1) Đặc trưng thể loại (thơ tự do/song thất lục bát/truyện ngắn), (2) Công thức trả lời câu hỏi Đọc hiểu theo mức độ (nhận biết – thông hiểu – vận dụng), và (3) Khung lập luận + kho dẫn chứng đời sống cập nhật cho Nghị luận xã hội.",
      },
    ],
    driveResources: LITERATURE_THCS_DRIVE_CATALOG["9"].resources,
    quiz: {
      question:
        "Một khổ thơ chuẩn thể Song thất lục bát có số tiếng ở 4 dòng lần lượt là:",
      options: ["7 – 7 – 6 – 8", "6 – 8 – 6 – 8", "7 – 7 – 7 – 7", "5 – 5 – 6 – 8"],
      correctIndex: 0,
      explanation:
        "Song thất (hai câu 7 tiếng) nối tiếp bởi lục bát (một câu 6 tiếng và một câu 8 tiếng) ⇒ 7 – 7 – 6 – 8.",
      followUpPrompt:
        "Tạo giúp mình 1 đề đọc hiểu Ngữ văn 9 (ngữ liệu ngoài SGK) kèm đáp án chuẩn và gợi ý viết đoạn nghị luận xã hội 200 chữ thi vào 10.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ NGỮ VĂN THPT 10–12 TỪ KHO NGU_VAN_THPT_SGK_SBT ====================
  new SubjectTopicNode({
    id: "lit-10-than-thoai-su-thi-tho-truyen-nghi-luan",
    subject: "Ngữ văn",
    grades: ["10"],
    title: "Ngữ văn 10 KNTT: Thần thoại – Sử thi, Thơ ca – Sân khấu dân gian & Viết bài phân tích tác phẩm",
    summary:
      "Trọn bộ kiến thức Ngữ văn Lớp 10 thống nhất từ năm 2026: Đặc trưng Thần thoại – Sử thi (không gian vũ trụ, nhân vật anh hùng cộng đồng), Vẻ đẹp thơ ca (nhân vật trữ tình, vần nhịp, hình ảnh), Nghệ thuật Chèo/Tuồng, Sửa lỗi dùng từ – lỗi trật tự từ – lỗi liên kết đoạn văn và kỹ năng viết bài nghị luận phân tích, đánh giá một tác phẩm truyện/thơ.",
    keywords: [
      "ngu van 10",
      "van 10",
      "than thoai",
      "su thi",
      "nhan vat tru tinh",
      "cheo tuong",
      "loi dung tu",
      "loi trat tu tu",
      "phan tich tac pham",
      "nghi luan van hoc 10",
    ],
    formulaHints: [
      "Thần thoại: Giải thích nguồn gốc vũ trụ/tự nhiên bằng trí tưởng tượng hoang đường; Sử thi: Ca ngợi người anh hùng đại diện cho sức mạnh và danh dự của cả cộng đồng",
      "Cấu trúc bài Phân tích – Đánh giá một tác phẩm truyện (Lớp 10): Mở bài (tác phẩm + chủ đề) → Thân bài (Chủ đề & tình huống → Phân tích nhân vật/chi tiết tiêu biểu → Đánh giá nghệ thuật kể chuyện) → Kết bài",
      "Sửa lỗi tiếng Việt trọng tâm: Lỗi lặp từ, lẫn lộn từ gần âm (VD: 'bàng quan' vs 'bàng quang'), sai trật tự từ làm mờ nghĩa câu",
    ],
    pitfalls: [
      "Nhầm 'nhân vật trữ tình' trong thơ (hình tượng bộc lộ cảm xúc trực tiếp trong bài thơ) với nhân vật trong truyện tự sự",
      "Viết bài phân tích tác phẩm văn học nhưng chỉ tóm tắt lại cốt truyện mà thiếu đánh giá nét đặc sắc về hình thức nghệ thuật",
    ],
    workedExample: {
      problem:
        "Phát hiện và sửa lỗi dùng từ trong câu: 'Nhờ có tinh thần cứu chữa tận tình, bệnh nhân đã qua cơn nguy kịch một cách yếu điểm.'",
      steps: [
        "Xác định lỗi: Dùng sai nghĩa từ Hán Việt 'yếu điểm' ('yếu điểm' nghĩa là điểm quan trọng bậc nhất, không phải 'điểm yếu' hay 'nguy hiểm', và ở đây ngữ cảnh hoàn toàn không hợp).",
        "Đề xuất sửa câu tự nhiên, chuẩn xác: 'Nhờ được bác sĩ cứu chữa tận tình, bệnh nhân đã vượt qua cơn nguy kịch.'",
      ],
      finalAnswer: "Lỗi dùng sai nghĩa từ 'yếu điểm' → lược bỏ/thay bằng diễn đạt chuẩn xác.",
    },
    faqs: [
      {
        q: "Làm thế nào phân biệt nhanh Thần thoại và Sử thi trong đề đọc hiểu Ngữ văn 10?",
        a: "Thần thoại thường ngắn, kể về các vị thần khai thiên lập địa; Sử thi có quy mô đồ sộ, lời văn trang trọng giàu so sánh phóng đại, ca ngợi chiến công của người anh hùng bộ tộc/cộng đồng.",
      },
    ],
    driveResources: LITERATURE_THPT_DRIVE_CATALOG["10"].resources,
    quiz: {
      question:
        "Đặc trưng nổi bật nhất của nhân vật trung tâm trong thể loại Sử thi là:",
      options: [
        "Người anh hùng có sức mạnh phi thường, đại diện cho lí tưởng và danh dự cộng đồng",
        "Người nông dân bình thường có số phận bất hạnh trong gia đình",
        "Các loài vật được nhân hóa để gửi gắm bài học đạo lí ngắn gọn",
        "Nhân vật bi kịch luôn đối mặt với mâu thuẫn nội tâm giằng xé đời thường",
      ],
      correctIndex: 0,
      explanation:
        "Nhân vật anh hùng sử thi (như Đăm Săn, Ô-đi-xê) kết tinh vẻ đẹp thể chất, trí tuệ và khát vọng chung của cả cộng đồng.",
      followUpPrompt:
        "Lập giúp mình dàn ý chuẩn viết bài nghị luận phân tích, đánh giá chủ đề và nghệ thuật của một bài thơ (Ngữ văn 10 KNTT).",
    },
  }),

  new SubjectTopicNode({
    id: "lit-11-truyen-tho-tuong-trung-ki-bi-kich",
    subject: "Ngữ văn",
    grades: ["11"],
    title: "Ngữ văn 11 KNTT: Điểm nhìn trần thuật, Thơ có yếu tố tượng trưng, Kí – Bi kịch & Nghị luận",
    summary:
      "Hệ thống hóa trọng tâm Ngữ văn Lớp 11 thống nhất từ năm 2026: Ngôi kể & Điểm nhìn trần thuật (toàn tri, hạn tri, dịch chuyển điểm nhìn) trong truyện ngắn hiện đại, Yếu tố tượng trưng trong thơ, Tùy bút – Tản văn – Bi kịch (xung đột bi kịch, hiệu ứng thanh lọc), Biện pháp lặp cấu trúc – Đối và Viết văn bản nghị luận xã hội/văn học sắc bén.",
    keywords: [
      "ngu van 11",
      "van 11",
      "diem nhin tran thuat",
      "ngoi ke",
      "tho tuong trung",
      "tuy but",
      "tan van",
      "bi kich",
      "lap cau truc",
      "nghi luan 11",
    ],
    formulaHints: [
      "Phân loại điểm nhìn: Điểm nhìn bên ngoài (quan sát hành vi, lời nói) vs Điểm nhìn bên trong (đi sâu vào tâm trạng, dòng ý thức nhân vật)",
      "Yếu tố tượng trưng trong thơ: Hình ảnh cụ thể nhưng gợi mở nhiều tầng nghĩa ẩn sâu, khơi gợi cảm giác tương giao (âm thanh – màu sắc – mùi vị)",
      "Đặc trưng Bi kịch: Xung đột không thể hòa giải giữa khát vọng cao đẹp với hoàn cảnh khắc nghiệt hoặc sai lầm nội tại của nhân vật anh hùng bi kịch",
    ],
    pitfalls: [
      "Đồng nhất 'ngôi kể' (ngôi thứ nhất 'tôi' / ngôi thứ ba) với 'điểm nhìn' (một truyện ngôi thứ ba vẫn có thể dịch chuyển điểm nhìn vào bên trong nhiều nhân vật khác nhau)",
      "Nhầm Tùy bút (giàu chất trữ tình, cái tôi phóng khoáng chủ quan) với Truyện ngắn (có cốt truyện chặt chẽ, xung đột và hệ thống nhân vật)",
    ],
    workedExample: {
      problem:
        "Giải thích ngắn gọn tác dụng của việc dịch chuyển điểm nhìn trần thuật trong truyện ngắn hiện đại (Ngữ văn 11).",
      steps: [
        "Dịch chuyển điểm nhìn (từ người kể chuyện sang điểm nhìn của từng nhân vật) giúp câu chuyện hiện lên đa chiều, khách quan và sống động hơn.",
        "Đồng thời mở rộng khả năng khám phá chiều sâu tâm lí phức tạp của nhân vật và lôi cuốn người đọc đồng cảm, tự suy ngẫm.",
      ],
      finalAnswer: "Tạo cái nhìn đa chiều, khắc họa sâu tâm lí nhân vật và tăng tính hấp dẫn tự sự.",
    },
    faqs: [
      {
        q: "Trong tùy bút và tản văn, yếu tố nào đóng vai trò sợi chỉ đỏ kết nối toàn bộ văn bản?",
        a: "Đó là hình tượng 'cái tôi' trữ tình của tác giả (với cảm xúc, suy tư, trải nghiệm và vốn hiểu biết phong phú) chứ không phải một cốt truyện có mở đầu – cao trào – kết thúc cố định.",
      },
    ],
    driveResources: LITERATURE_THPT_DRIVE_CATALOG["11"].resources,
    quiz: {
      question:
        "Khi người kể chuyện ngôi thứ ba biết hết mọi sự việc quá khứ, hiện tại và đi sâu vào mọi suy nghĩ thầm kín của tất cả nhân vật, đó là kiểu người kể chuyện:",
      options: [
        "Người kể chuyện toàn tri",
        "Người kể chuyện hạn tri",
        "Người kể chuyện ngôi thứ nhất xưng 'tôi'",
        "Người kể chuyện nhân chứng bên ngoài",
      ],
      correctIndex: 0,
      explanation:
        "Người kể chuyện toàn tri (omniscient) có khả năng bao quát mọi không gian, thời gian và thế giới nội tâm của mọi nhân vật.",
      followUpPrompt:
        "Hướng dẫn mình cách phân tích điểm nhìn trần thuật và ngôi kể trong một đoạn trích truyện ngắn (Ngữ văn 11 KNTT).",
    },
  }),

  new SubjectTopicNode({
    id: "lit-12-on-thi-thpt-doc-hieu-nghi-luan-600-chu",
    subject: "Ngữ văn",
    grades: ["12"],
    title: "Ngữ văn 12 Ôn thi TN THPT: Đọc hiểu ngoài SGK, Biện pháp Nói mỉa – Nghịch ngữ & Viết 200/600 chữ",
    summary:
      "Cẩm nang về đích 9+ kỳ thi Tốt nghiệp THPT từ năm 2026 (100% ngữ liệu ngoài SGK — Đọc hiểu 4 điểm + Viết 6 điểm): Tiểu thuyết hiện đại – Thơ có yếu tố siêu thực – Hài kịch – Phóng sự/Hồi kí – Văn nghị luận, Phong cách sáng tác (Cổ điển, Hiện thực, Lãng mạn), Biện pháp Nói mỉa – Nghịch ngữ, Đoạn Nghị luận 200 chữ và Bài Nghị luận xã hội/văn học 600 chữ.",
    keywords: [
      "ngu van 12",
      "van 12",
      "on thi thpt ngu van",
      "doc hieu thpt",
      "nghi luan 600 chu",
      "doan van 200 chu",
      "noi mia",
      "nghich ngu",
      "phong cach hien thuc",
      "phong cach lang man",
      "so sanh hai tac pham",
      "phong su hoi ki",
    ],
    formulaHints: [
      "Cấu trúc đề thi TN THPT từ 2025–2026 (120 phút): Phần I Đọc hiểu (4,0đ — 5 câu từ nhận biết đến vận dụng) + Phần II Viết (6,0đ — 1 đoạn văn 200 chữ 2,0đ + 1 bài văn 600 chữ 4,0đ)",
      "Nghịch ngữ: Kết hợp hai từ ngữ biểu thị hai khái niệm đối lập nhau trong cùng một cụm từ nhằm tạo ấn tượng mạnh, lật mở bản chất sâu sắc (VD: 'hạnh phúc của một tang gia')",
      "Bài Nghị luận xã hội 600 chữ: Mở bài (dẫn dắt trực tiếp/gián tiếp) → Giải thích → Phân tích & Chứng minh (ít nhất 2 luận điểm + 2 dẫn chứng xác thực) → Bàn luận mở rộng / Phản biện → Bài học nhận thức & hành động của thế hệ trẻ → Kết bài",
    ],
    pitfalls: [
      "Phân bổ thời gian mất cân đối (sa đà quá 35 phút cho Đọc hiểu khiến bài Nghị luận 600 chữ 4 điểm bị viết vội, thiếu kết bài)",
      "Dùng dẫn chứng quá chung chung, thiếu tên nhân vật/sự kiện cụ thể hoặc sao chép lại ngữ liệu Đọc hiểu mà không phát triển lập luận riêng",
    ],
    workedExample: {
      problem:
        "Phân bổ thời gian chuẩn chiến thuật 120 phút làm bài thi Tốt nghiệp THPT môn Ngữ văn đạt điểm tối ưu.",
      steps: [
        "Phần I — Đọc hiểu (4,0 điểm): Dành tối đa 25–30 phút, trả lời đúng trọng tâm từng câu bằng gạch đầu dòng/đoạn ngắn rõ ý.",
        "Phần II, Câu 1 — Đoạn văn 200 chữ (2,0 điểm): Dành 25 phút, đảm bảo đúng hình thức 1 đoạn văn duy nhất (khoảng 2/3 trang giấy thi).",
        "Phần II, Câu 2 — Bài văn 600 chữ (4,0 điểm): Dành 55–60 phút, trình bày đủ 3 phần Mở – Thân – Kết rõ luận điểm, có dẫn chứng thời sự/văn học và lập luận phản biện; dành 5 phút cuối rà lỗi chính tả.",
      ],
      finalAnswer: "Chiến thuật 30 – 25 – 60 – 5 phút (tổng 120 phút).",
    },
    faqs: [
      {
        q: "Đề thi TN THPT mới yêu cầu so sánh, đánh giá hai tác phẩm truyện hoặc thơ thì triển khai thân bài thế nào?",
        a: "Theo 4 bước rõ ràng: (1) Khái quát 2 tác giả/tác phẩm và vấn đề cần so sánh, (2) Phân tích ngắn gọn từng đối tượng, (3) Chỉ ra điểm TƯƠNG ĐỒNG và KHÁC BIỆT về nội dung lẫn nghệ thuật, (4) Lí giải nguyên nhân (phong cách tác giả, bối cảnh thời đại) và đánh giá giá trị đóng góp.",
      },
    ],
    driveResources: LITERATURE_THPT_DRIVE_CATALOG["12"].resources,
    quiz: {
      question:
        "Cụm từ 'Hạnh phúc của một tang gia' (Vũ Trọng Phụng) sử dụng biện pháp tu từ nào để tạo hiệu ứng châm biếm sâu cay?",
      options: ["Nghịch ngữ (kết hợp nói mỉa)", "So sánh ngang bằng", "Nhân hóa", "Hoán dụ"],
      correctIndex: 0,
      explanation:
        "Ghép hai khái niệm đối lập hoàn toàn ('hạnh phúc' và 'tang gia') tạo nên Nghịch ngữ mang sắc thái châm biếm, phơi bày sự giả dối của xã hội thượng lưu rởm.",
      followUpPrompt:
        "Tạo giúp mình 1 đề thi thử Ngữ văn TN THPT 2026 chuẩn cấu trúc 4đ Đọc hiểu + 6đ Viết (đoạn 200 chữ & bài 600 chữ) kèm hướng dẫn chấm chi tiết.",
    },
  }),

  // ==================== BỔ SUNG CHUYÊN ĐỀ TIẾNG ANH THCS 6–9 TỪ KHO TIENG_ANH (GLOBAL SUCCESS) ====================
  new SubjectTopicNode({
    id: "eng-06-global-success-tenses-phonics-vocab",
    subject: "Tiếng Anh",
    grades: ["6"],
    title: "Tiếng Anh 6 Global Success: Hiện tại đơn – Hiện tại tiếp diễn, So sánh hơn/nhất & Câu điều kiện loại 1",
    summary:
      "Hệ thống kiến thức nền tảng Tiếng Anh 6 chuẩn SGK Global Success (12 Units — Tập 1 & Tập 2): Thì Hiện tại đơn & Hiện tại tiếp diễn, Sở hữu cách ('s), Giới từ chỉ nơi chốn, Danh từ đếm được/không đếm được, Động từ khuyết thiếu (should/might), So sánh hơn – nhất của tính từ và Câu điều kiện loại 1.",
    keywords: [
      "tieng anh 6",
      "english 6",
      "global success 6",
      "present simple",
      "present continuous",
      "hien tai don",
      "hien tai tiep dien",
      "so sanh hon",
      "so sanh nhat",
      "conditional type 1",
      "cau dieu kien loai 1",
      "countable uncountable",
    ],
    formulaHints: [
      "Hiện tại đơn (Present Simple): S + V(s/es) (he/she/it thêm -s/-es); phủ định don't/doesn't + V-inf. Dấu hiệu: always, usually, often, sometimes, every day",
      "Hiện tại tiếp diễn (Present Continuous): S + am/is/are + V-ing. Dấu hiệu: now, at the moment, Look!, Listen!",
      "Câu điều kiện loại 1 (Unit 11 — Our Greener World): If + S + V(hiện tại đơn), S + will/won't + V-inf",
      "So sánh nhất tính từ ngắn: the + adj-est (the tallest); tính từ dài: the most + adj (the most modern)",
    ],
    pitfalls: [
      "Quên thêm -s/-es cho động từ với chủ ngữ ngôi thứ 3 số ít (He/She/It/Lan) ở thì Hiện tại đơn",
      "Dùng sai 'will' ngay trong mệnh đề If của Câu điều kiện loại 1 (sai: 'If it will rain' → đúng: 'If it rains')",
    ],
    workedExample: {
      problem:
        "Chia đúng động từ trong ngoặc: If we (plant) _____ more trees, the air (be) _____ fresher.",
      steps: [
        "Nhận diện cấu trúc Câu điều kiện loại 1 diễn tả kết quả có thật trong tương lai (mệnh đề If + Hiện tại đơn, mệnh đề chính + will + V-inf).",
        "Chủ ngữ 'we' ở Hiện tại đơn giữ nguyên động từ 'plant'; mệnh đề chính dùng 'will be'.",
      ],
      finalAnswer: "plant — will be",
    },
    faqs: [
      {
        q: "Khi nào dùng 'a/an', 'some', 'any' trong Tiếng Anh 6?",
        a: "'a/an' đi với danh từ đếm được số ít; 'some' dùng trong câu khẳng định và lời mời (Would you like some tea?); 'any' dùng trong câu phủ định và câu hỏi.",
      },
    ],
    driveResources: ENGLISH_THCS_DRIVE_CATALOG["6"].resources,
    quiz: {
      question:
        "Chọn đáp án đúng hoàn thành câu: 'Listen! Someone _____ at the door.'",
      options: ["is knocking", "knocks", "knocked", "will knock"],
      correctIndex: 0,
      explanation:
        "Dấu hiệu 'Listen!' báo hành động đang xảy ra ngay tại thời điểm nói ⇒ dùng thì Hiện tại tiếp diễn (is knocking).",
      followUpPrompt:
        "Tạo giúp mình 10 câu bài tập phân biệt Hiện tại đơn và Hiện tại tiếp diễn kèm giải thích (Tiếng Anh 6 Global Success).",
    },
  }),

  new SubjectTopicNode({
    id: "eng-07-global-success-past-simple-connectors-comparison",
    subject: "Tiếng Anh",
    grades: ["7"],
    title: "Tiếng Anh 7 Global Success: Quá khứ đơn (-ed), So sánh ngang bằng, Liên từ & Đại từ sở hữu",
    summary:
      "Trọng tâm Tiếng Anh 7 chuẩn SGK & SBT Global Success (12 Units): Động từ chỉ sở thích, Thì Quá khứ đơn & quy tắc phát âm đuôi -ed (/ɪd/, /t/, /d/), So sánh với like / different from / (not) as...as, Lượng từ (some/a lot of/lots of), Liên từ nhượng bộ (although/though/however), Câu hỏi Yes/No & Đại từ sở hữu (mine/yours/ours).",
    keywords: [
      "tieng anh 7",
      "english 7",
      "global success 7",
      "past simple",
      "qua khu don",
      "phat am ed",
      "as as",
      "different from",
      "although however",
      "possessive pronouns",
      "dai tu so huu",
      "should shouldnt",
    ],
    formulaHints: [
      "Phát âm đuôi -ed chuẩn: /ɪd/ sau âm /t, d/ (wanted, needed); /t/ sau âm vô thanh /p, k, f, s, ʃ, tʃ/ (watched, washed, stopped); /d/ sau các âm hữu thanh còn lại (played, lived)",
      "So sánh lớp 7 (Unit 4): S1 + be + (not) as + adj + as + S2; S1 + be + different from + S2",
      "Although / Though + Mệnh đề (S + V) ↔ However, + Mệnh đề (đứng đầu câu hoặc sau dấu chấm phẩy, luôn có dấu phẩy theo sau)",
      "Đại từ sở hữu thay thế cho (Tính từ sở hữu + Danh từ): my bike → mine, her book → hers, our school → ours",
    ],
    pitfalls: [
      "Dùng cùng lúc cả 'Although' và 'but' trong một câu tiếng Anh (sai: 'Although it rained, but we went out' → bỏ 'but')",
      "Nhầm cách phát âm đuôi -ed theo chữ cái thay vì âm cuối (VD: 'laughed' kết thúc bằng âm /f/ nên đọc /t/, không phải /d/)",
    ],
    workedExample: {
      problem:
        "Viết lại câu không đổi nghĩa dùng 'Although': The film had a silly plot, but many people enjoyed it.",
      steps: [
        "Đặt 'Although' lên đầu mệnh đề chỉ sự nhượng bộ ('The film had a silly plot').",
        "Bỏ từ nối 'but' ở giữa, giữ nguyên dấu phẩy ngăn cách hai mệnh đề.",
      ],
      finalAnswer: "Although the film had a silly plot, many people enjoyed it.",
    },
    faqs: [
      {
        q: "Mẹo nhớ nhanh 3 nhóm phát âm đuôi -ed để không bao giờ mất điểm câu trắc nghiệm?",
        a: "Nhớ mẹo 2 câu: (1) /ɪd/: 'Tiền Đô' (/t/, /d/); (2) /t/: 'Khi Sang Sông Phải Chờ Thu Phí' (/k, s, ʃ, p, tʃ, θ, f/); còn lại tất cả đọc là /d/.",
      },
    ],
    driveResources: ENGLISH_THCS_DRIVE_CATALOG["7"].resources,
    quiz: {
      question:
        "Từ nào sau đây có phần gạch chân '-ed' phát âm KHÁC với các từ còn lại?",
      options: ["decided", "watched", "washed", "stopped"],
      correctIndex: 0,
      explanation:
        "'decided' kết thúc bằng âm /d/ nên đọc /ɪd/; ba từ còn lại ('watched', 'washed', 'stopped') đều kết thúc bằng âm vô thanh nên đọc /t/.",
      followUpPrompt:
        "Cho mình 10 câu luyện phát âm đuôi -ed và bài tập viết lại câu với Although / However (Tiếng Anh 7 Global Success).",
    },
  }),

  new SubjectTopicNode({
    id: "eng-08-global-success-gerunds-passive-reported-complex",
    subject: "Tiếng Anh",
    grades: ["8"],
    title: "Tiếng Anh 8 Global Success: V-ing/to-V, So sánh trạng từ, Quá khứ tiếp diễn & Câu tường thuật",
    summary:
      "Hệ thống ngữ pháp trọng tâm Tiếng Anh 8 Global Success (12 Units): Động từ chỉ sự yêu thích (love/fancy/detest + V-ing), So sánh hơn của trạng từ, Câu ghép & Câu phức với mệnh đề trạng ngữ chỉ thời gian, Thì Quá khứ tiếp diễn (when/while), Câu điều kiện loại 1 với unless và Câu tường thuật (Reported Speech — câu trần thuật & câu hỏi).",
    keywords: [
      "tieng anh 8",
      "english 8",
      "global success 8",
      "verbs of liking",
      "gerund",
      "comparative adverbs",
      "past continuous",
      "qua khu tiep dien",
      "when while",
      "reported speech",
      "cau tuong thuat",
      "unless",
    ],
    formulaHints: [
      "Quá khứ tiếp diễn + Quá khứ đơn: Hành động đang diễn ra (was/were + V-ing) thì hành động khác xen vào (V-ed/V2) — VD: While I was studying, the power went out",
      "So sánh hơn của trạng từ: adv ngắn + -er (faster, harder); more + adv dài đuôi -ly (more carefully, more fluently); bất quy tắc: well → better, badly → worse",
      "Câu tường thuật (Unit 11–12): Lùi 1 thì (Hiện tại đơn → Quá khứ đơn, will → would, can → could) + đổi đại từ + đổi trạng ngữ thời gian/nơi chốn (now → then, today → that day, here → there)",
      "Unless = If ... not (Unless you hurry, you will miss the bus = If you don't hurry, ...)",
    ],
    pitfalls: [
      "Quên đảo lại trật tự chủ ngữ trước động từ khi chuyển câu hỏi sang Câu tường thuật (sai: 'She asked where did I live' → đúng: 'She asked where I lived')",
      "Sau 'fancy / detest / enjoy / mind' lại chia 'to-V' thay vì bắt buộc dùng 'V-ing'",
    ],
    workedExample: {
      problem:
        "Chuyển sang câu tường thuật (Reported Speech): Nam asked Mai: 'Will you join the science club tomorrow?'",
      steps: [
        "Đây là câu hỏi Yes/No → dùng từ nối 'if' hoặc 'whether'.",
        "Đổi trật tự về câu khẳng định (S + V), đổi 'you' → 'she', lùi thì 'will' → 'would', đổi 'tomorrow' → 'the next day / the following day'.",
      ],
      finalAnswer:
        "Nam asked Mai if she would join the science club the next day.",
    },
    faqs: [
      {
        q: "Khi nào dùng 'when' và khi nào dùng 'while' với thì Quá khứ tiếp diễn?",
        a: "Sau 'while' hầu như luôn là hành động kéo dài ở Quá khứ tiếp diễn (was/were + V-ing). Sau 'when' thường là hành động ngắn xen vào ở Quá khứ đơn (V2/V-ed), hoặc cả hai hành động ngắn nối tiếp nhau.",
      },
    ],
    driveResources: ENGLISH_THCS_DRIVE_CATALOG["8"].resources,
    quiz: {
      question:
        "Chọn đáp án đúng hoàn thành câu: 'My sister detests _____ up early on Sundays.'",
      options: ["getting", "to get", "get", "got"],
      correctIndex: 0,
      explanation:
        "Động từ 'detest' (ghét cay ghét đắng) luôn đi với danh động từ V-ing ⇒ 'getting'.",
      followUpPrompt:
        "Luyện giúp mình 10 câu chuyển đổi Câu tường thuật (cả câu kể và câu hỏi) chuẩn Tiếng Anh 8 Global Success.",
    },
  }),

  new SubjectTopicNode({
    id: "eng-09-global-success-on-thi-vao-10-grammar-writing",
    subject: "Tiếng Anh",
    grades: ["9"],
    title: "Tiếng Anh 9 Global Success — Ôn thi vào 10: Phrasal Verbs, Wish, Mệnh đề quan hệ & Viết lại câu 9+",
    summary:
      "Cẩm nang thực chiến thi vào lớp 10 chuẩn Tiếng Anh 9 Global Success (12 Units): Từ để hỏi + to-V, Cụm động từ (Phrasal Verbs), So sánh kép (The more..., the more...), Câu ước Wish ở hiện tại, Hiện tại hoàn thành, Câu tường thuật nâng cao, Mệnh đề quan hệ xác định & không xác định, Mệnh đề chỉ kết quả/nhượng bộ (so...that / such...that / although / despite) và Đọc hiểu thi vào 10.",
    keywords: [
      "tieng anh 9",
      "english 9",
      "global success 9",
      "on thi vao 10 tieng anh",
      "phrasal verbs",
      "cum dong tu",
      "double comparison",
      "so sanh kep",
      "wish",
      "cau uoc",
      "relative clauses",
      "menh de quan he",
      "present perfect",
      "viet lai cau thi vao 10",
    ],
    formulaHints: [
      "So sánh kép (Unit 2): The + so sánh hơn + S1 + V1, the + so sánh hơn + S2 + V2 (The bigger the city is, the higher the living cost gets)",
      "Câu ước ở hiện tại (Unit 4): S + wish(es) + S + V(quá khứ đơn) / were (dùng 'were' cho mọi ngôi trong văn viết chuẩn thi vào 10)",
      "Mệnh đề quan hệ (Unit 9–10): who (người), which (vật), whose + N (sở hữu); KHÔNG dùng 'that' sau dấu phẩy (mệnh đề quan hệ không xác định) hoặc sau giới từ",
      "Chuyển đổi kinh điển thi vào 10: Although/Though + S + V ↔ Despite / In spite of + V-ing / N-phrase; so + adj/adv + that ↔ such + (a/an) + adj + N + that",
    ],
    pitfalls: [
      "Dùng đại từ quan hệ 'that' ngay sau dấu phẩy trong mệnh đề quan hệ không xác định (sai: 'Ha Noi, that is...' → đúng: 'Ha Noi, which is...')",
      "Quên đổi 'Although + S + V' thành cụm danh từ/V-ing khi viết lại bằng 'Despite / In spite of'",
      "Chia sai thì Hiện tại hoàn thành với 'since' (+ mốc thời gian) và 'for' (+ khoảng thời gian)",
    ],
    workedExample: {
      problem:
        "Viết lại câu chuẩn đề thi vào 10 không đổi nghĩa: Although the traffic was heavy, they arrived at the airport on time. → Despite _____.",
      steps: [
        "Cấu trúc 'Despite + Cụm danh từ (adj + N)' không có động từ chia thì.",
        "Biến mệnh đề 'the traffic was heavy' thành cụm danh từ 'the heavy traffic'.",
      ],
      finalAnswer:
        "Despite the heavy traffic, they arrived at the airport on time.",
    },
    faqs: [
      {
        q: "Cấu trúc câu nào xuất hiện với tần suất cao nhất trong đề thi Tiếng Anh vào lớp 10 các tỉnh/thành?",
        a: "Top 6 dạng chắc chắn gặp: (1) Phát âm -ed / -s / nguyên âm & Trọng âm 2–3 âm tiết, (2) Phrasal verbs thông dụng (pass down, get on with, cut down on, turn off...), (3) Câu ước Wish & Câu điều kiện, (4) Mệnh đề quan hệ, (5) Câu tường thuật & So sánh kép, (6) Chuyển đổi Although ↔ Despite và Quá khứ đơn ↔ Hiện tại hoàn thành.",
      },
    ],
    driveResources: ENGLISH_THCS_DRIVE_CATALOG["9"].resources,
    quiz: {
      question:
        "Chọn đáp án đúng: 'The _____ you practice speaking English, the _____ confident you become.'",
      options: [
        "more — more",
        "most — most",
        "more — most",
        "much — more",
      ],
      correctIndex: 0,
      explanation:
        "Cấu trúc So sánh kép (Double Comparison): The + so sánh hơn..., the + so sánh hơn... ⇒ 'The more..., the more...'.",
      followUpPrompt:
        "Tạo giúp mình 1 đề luyện thi Tiếng Anh vào lớp 10 (15 câu trọng tâm: Phrasal verbs, Wish, Mệnh đề quan hệ, So sánh kép, Viết lại câu) kèm đáp án và giải thích chi tiết.",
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

export const SITE_BASE_URL = "https://lms.d10hub.io.vn";

export function getMeshNodeById(id: string): BaseQuantumNode | undefined {
  return QUANTUM_MESH_NODES.find((node) => node.id === id);
}

export function getAllTopicNodes(): SubjectTopicNode[] {
  return QUANTUM_MESH_NODES.filter(
    (node): node is SubjectTopicNode => node instanceof SubjectTopicNode
  );
}

export function getRelatedNodes(
  current: BaseQuantumNode,
  limit = 4
): BaseQuantumNode[] {
  return QUANTUM_MESH_NODES.filter((n) => n.id !== current.id)
    .sort((a, b) => {
      const aScore =
        (a.subject === current.subject ? 2 : 0) +
        (a.grades.some((g) => current.grades.includes(g)) ? 1 : 0);
      const bScore =
        (b.subject === current.subject ? 2 : 0) +
        (b.grades.some((g) => current.grades.includes(g)) ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, limit);
}

export function getMcpToolManifest() {
  return {
    protocol: "mcp-ready-http-json",
    provider: "Điểm 10+ Online (MMP 2.0 Knowledge Mesh)",
    tools: [
      {
        name: "search_d10_knowledge_mesh",
        description:
          "Tra cứu nút tri thức chuẩn SGK KNTT (Toán, KHTN, Vật lí, Hóa học, Sinh học, Tin học, Ngữ văn, Tiếng Anh) và thông tin khóa học chính thức của Điểm 10+.",
        endpoint: "/api/knowledge",
        method: "GET",
        parameters: {
          subject:
            "Tên môn học (Toán học, Khoa học tự nhiên, Vật lí, Hóa học, Sinh học, Tin học, Ngữ văn, Tiếng Anh)",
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
