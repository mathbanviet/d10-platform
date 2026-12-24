import fs from "node:fs";
import path from "node:path";

export type SgkItemKind =
  | "mo-dau"
  | "hoat-dong"
  | "luyen-tap"
  | "van-dung"
  | "bai-tap"
  | "thu-thach";

export interface SgkBookLessonRef {
  slug: string;
  title: string;
  shortTitle?: string;
}

export interface SgkBookChapter {
  id: string;
  volume: 1 | 2;
  title: string;
  lessons: SgkBookLessonRef[];
}

export interface SgkBookManifest {
  slug: string;
  subject: string;
  grade: number;
  series: string;
  title: string;
  shortTitle: string;
  description: string;
  updatedAt: string;
  chapters: SgkBookChapter[];
}

export interface SgkQuickQuiz {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface SgkTheoryBlock {
  heading: string;
  subHeading?: string;
  boxTitle?: string;
  boxContent: string[];
  example?: string[];
  note?: string;
  diagramId?: string;
  diagramCaption?: string;
}

export interface SgkLessonTheory {
  slug: string;
  title: string;
  summary: string;
  blocks: SgkTheoryBlock[];
}

export interface SgkExerciseItem {
  slug: string;
  kind: SgkItemKind;
  label: string;
  sectionTitle: string;
  page: number;
  pageLabel?: string;
  excerpt: string;
  prompt: string;
  hint?: string;
  solution: string[];
  huy990Tip?: string;
  diagramId?: string;
  diagramCaption?: string;
  solutionDiagramId?: string;
  solutionDiagramCaption?: string;
  svgDiagram?: string;
}

export interface SgkLessonFile {
  bookSlug: string;
  lessonSlug: string;
  chapterId: string;
  volume: 1 | 2;
  title: string;
  seoTitle: string;
  summary: string;
  updatedAt: string;
  relatedExamSlug?: string;
  theory?: SgkLessonTheory;
  quickQuizzes?: SgkQuickQuiz[];
  items: SgkExerciseItem[];
}

export interface ResolvedSgkTheoryContext {
  book: SgkBookManifest;
  lesson: SgkLessonFile;
  chapter: SgkBookChapter | null;
  theory: SgkLessonTheory;
  prevLesson: SgkBookLessonRef | null;
  nextLesson: SgkBookLessonRef | null;
}

export interface ResolvedSgkItemContext {
  book: SgkBookManifest;
  lesson: SgkLessonFile;
  chapter: SgkBookChapter | null;
  item: SgkExerciseItem;
  prevItem: SgkExerciseItem | null;
  nextItem: SgkExerciseItem | null;
  prevLesson: SgkBookLessonRef | null;
  nextLesson: SgkBookLessonRef | null;
}

export interface ResolvedSgkLessonContext {
  book: SgkBookManifest;
  lessonRef: SgkBookLessonRef;
  chapter: SgkBookChapter | null;
  lesson: SgkLessonFile | null;
  prevLesson: SgkBookLessonRef | null;
  nextLesson: SgkBookLessonRef | null;
}

const SGK_ROOT_DIR = path.join(process.cwd(), "data", "sgk");

/** Lấy danh sách toàn bộ đầu sách SGK đang có trong data/sgk/. */
export function getAllSgkBooks(): SgkBookManifest[] {
  if (!fs.existsSync(SGK_ROOT_DIR)) return [];
  const entries = fs.readdirSync(SGK_ROOT_DIR, { withFileTypes: true });
  const books: SgkBookManifest[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const bookFile = path.join(SGK_ROOT_DIR, entry.name, "book.json");
    if (!fs.existsSync(bookFile)) continue;
    try {
      const raw = fs.readFileSync(bookFile, "utf-8");
      const parsed = JSON.parse(raw) as SgkBookManifest;
      if (parsed && parsed.slug && parsed.title) {
        books.push(parsed);
      }
    } catch {
      // Bỏ qua file lỗi để không làm gãy build
    }
  }

  return books.sort((a, b) => a.grade - b.grade || a.title.localeCompare(b.title));
}

export function getSgkBookBySlug(bookSlug: string): SgkBookManifest | null {
  const bookFile = path.join(SGK_ROOT_DIR, bookSlug, "book.json");
  if (!fs.existsSync(bookFile)) return null;
  try {
    const raw = fs.readFileSync(bookFile, "utf-8");
    return JSON.parse(raw) as SgkBookManifest;
  } catch {
    return null;
  }
}

/** Đọc toàn bộ các file bài học JSON đã biên soạn trong 1 cuốn sách. */
export function getSgkLessonsForBook(bookSlug: string): SgkLessonFile[] {
  const dir = path.join(SGK_ROOT_DIR, bookSlug);
  if (!fs.existsSync(dir)) return [];

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && f !== "book.json");

  const lessons: SgkLessonFile[] = [];
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(dir, file), "utf-8");
      const parsed = JSON.parse(raw) as SgkLessonFile;
      if (parsed && parsed.lessonSlug && Array.isArray(parsed.items)) {
        lessons.push(parsed);
      }
    } catch {
      // ignore invalid file
    }
  }
  return lessons;
}

export function getSgkLessonBySlug(
  bookSlug: string,
  lessonSlug: string
): SgkLessonFile | null {
  const directPath = path.join(SGK_ROOT_DIR, bookSlug, `${lessonSlug}.json`);
  if (fs.existsSync(directPath)) {
    try {
      return JSON.parse(fs.readFileSync(directPath, "utf-8")) as SgkLessonFile;
    } catch {
      return null;
    }
  }
  return (
    getSgkLessonsForBook(bookSlug).find((l) => l.lessonSlug === lessonSlug) ??
    null
  );
}

/** Trả về danh sách phẳng tất cả lessonRef trong sách theo đúng thứ tự Chương → Bài. */
export function getFlatLessonRefs(book: SgkBookManifest): SgkBookLessonRef[] {
  return book.chapters.flatMap((ch) => ch.lessons);
}

/** Phân giải slug ở Tầng 2 (Trang Bài học). */
export function resolveSgkLesson(
  bookSlug: string,
  slug: string
): ResolvedSgkLessonContext | null {
  const book = getSgkBookBySlug(bookSlug);
  if (!book) return null;

  const flat = getFlatLessonRefs(book);
  const idx = flat.findIndex((ref) => ref.slug === slug);
  if (idx === -1) return null;

  const lessonRef = flat[idx];
  if (!lessonRef) return null;

  const chapter =
    book.chapters.find((ch) => ch.lessons.some((l) => l.slug === slug)) ?? null;
  const lesson = getSgkLessonBySlug(bookSlug, slug);

  return {
    book,
    lessonRef,
    chapter,
    lesson,
    prevLesson: idx > 0 ? (flat[idx - 1] ?? null) : null,
    nextLesson: idx < flat.length - 1 ? (flat[idx + 1] ?? null) : null,
  };
}

/** Phân giải slug ở Tầng 3 (Trang Chi tiết từng Bài tập / Hoạt động). */
export function resolveSgkItem(
  bookSlug: string,
  itemSlug: string
): ResolvedSgkItemContext | null {
  const book = getSgkBookBySlug(bookSlug);
  if (!book) return null;

  const lessons = getSgkLessonsForBook(bookSlug);
  for (const lesson of lessons) {
    const idx = lesson.items.findIndex((it) => it.slug === itemSlug);
    if (idx !== -1) {
      const item = lesson.items[idx];
      if (!item) continue;
      const flat = getFlatLessonRefs(book);
      const lessonIdx = flat.findIndex((ref) => ref.slug === lesson.lessonSlug);
      const chapter =
        book.chapters.find((ch) => ch.id === lesson.chapterId) ?? null;
      return {
        book,
        lesson,
        chapter,
        item,
        prevItem: idx > 0 ? (lesson.items[idx - 1] ?? null) : null,
        nextItem: idx < lesson.items.length - 1 ? (lesson.items[idx + 1] ?? null) : null,
        prevLesson: lessonIdx > 0 ? (flat[lessonIdx - 1] ?? null) : null,
        nextLesson:
          lessonIdx !== -1 && lessonIdx < flat.length - 1
            ? (flat[lessonIdx + 1] ?? null)
            : null,
      };
    }
  }
  return null;
}

/** Phân giải slug ở Tầng 3 (Trang Lý thuyết của Bài học). */
export function resolveSgkTheory(
  bookSlug: string,
  theorySlug: string
): ResolvedSgkTheoryContext | null {
  const book = getSgkBookBySlug(bookSlug);
  if (!book) return null;

  const lessons = getSgkLessonsForBook(bookSlug);
  for (const lesson of lessons) {
    if (lesson.theory && lesson.theory.slug === theorySlug) {
      const flat = getFlatLessonRefs(book);
      const lessonIdx = flat.findIndex((ref) => ref.slug === lesson.lessonSlug);
      const chapter =
        book.chapters.find((ch) => ch.id === lesson.chapterId) ?? null;
      return {
        book,
        lesson,
        chapter,
        theory: lesson.theory,
        prevLesson: lessonIdx > 0 ? (flat[lessonIdx - 1] ?? null) : null,
        nextLesson:
          lessonIdx !== -1 && lessonIdx < flat.length - 1
            ? (flat[lessonIdx + 1] ?? null)
            : null,
      };
    }
  }
  return null;
}

/** Tập hợp toàn bộ slug hợp lệ (Bài học Tầng 2, Lý thuyết & từng Bài tập Tầng 3) cho generateStaticParams & sitemap. */
export function getAllSgkSubPaths(): Array<{
  bookSlug: string;
  slug: string;
  kind: "lesson" | "theory" | "item";
  updatedAt: string;
}> {
  const result: Array<{
    bookSlug: string;
    slug: string;
    kind: "lesson" | "theory" | "item";
    updatedAt: string;
  }> = [];

  for (const book of getAllSgkBooks()) {
    const lessons = getSgkLessonsForBook(book.slug);
    const lessonMap = new Map(lessons.map((l) => [l.lessonSlug, l]));

    // Tầng 2: tất cả bài học trong mục lục sách
    for (const ref of getFlatLessonRefs(book)) {
      const loaded = lessonMap.get(ref.slug);
      result.push({
        bookSlug: book.slug,
        slug: ref.slug,
        kind: "lesson",
        updatedAt: loaded?.updatedAt ?? book.updatedAt,
      });
    }

    // Tầng 3: Lý thuyết + từng câu hỏi / hoạt động / luyện tập trong các bài đã biên soạn
    for (const lesson of lessons) {
      if (lesson.theory?.slug) {
        result.push({
          bookSlug: book.slug,
          slug: lesson.theory.slug,
          kind: "theory",
          updatedAt: lesson.updatedAt,
        });
      }
      for (const item of lesson.items) {
        result.push({
          bookSlug: book.slug,
          slug: item.slug,
          kind: "item",
          updatedAt: lesson.updatedAt,
        });
      }
    }
  }

  return result;
}

export function getSgkItemKindBadge(kind: SgkItemKind): {
  label: string;
  className: string;
} {
  switch (kind) {
    case "mo-dau":
      return {
        label: "Mở đầu",
        className: "bg-sky-100 text-sky-800 border-sky-200",
      };
    case "hoat-dong":
      return {
        label: "Hoạt động",
        className: "bg-indigo-100 text-indigo-800 border-indigo-200",
      };
    case "luyen-tap":
      return {
        label: "Luyện tập",
        className: "bg-emerald-100 text-emerald-800 border-emerald-200",
      };
    case "van-dung":
      return {
        label: "Vận dụng",
        className: "bg-amber-100 text-amber-800 border-amber-200",
      };
    case "thu-thach":
      return {
        label: "Thử thách nhỏ",
        className: "bg-rose-100 text-rose-800 border-rose-200",
      };
    case "bai-tap":
    default:
      return {
        label: "Bài tập SGK",
        className: "bg-blue-100 text-[#004d95] border-blue-200",
      };
  }
}
