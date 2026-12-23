import fs from "node:fs";
import path from "node:path";

export interface PostImage {
  src: string;
  caption: string;
}

export interface ExamQuestion {
  number: number;
  points: string;
  prompt: string;
  hint?: string;
  solution: string[];
  svgDiagram?: string;
  diagramCaption?: string;
}

export interface EditorialPost {
  slug: string;
  type: "exam" | "news" | "guide";
  layout: "editorial";
  syncToKnowledgeHub: boolean;
  subject: string;
  grades: number[];
  category: string;
  semester?: string;
  schoolYear?: string;
  headerBrand: string;
  author: string;
  publishedAt: string;
  examDate?: string;
  durationMinutes?: number;
  title: string;
  sapo: string;
  pdfUrl?: string;
  coverImage?: string;
  examImages?: PostImage[];
  tags: string[];
  badges: string[];
  bodyMarkdown?: string;
  questions: ExamQuestion[];
}

const POSTS_DIR = path.join(process.cwd(), "data", "posts");

/** Kiểm tra file tĩnh trong public/ có thực sự tồn tại trên đĩa không (tránh 404/ảnh vỡ). */
export function publicAssetExists(publicUrl?: string): boolean {
  if (!publicUrl || !publicUrl.startsWith("/")) return false;
  const fullPath = path.join(process.cwd(), "public", publicUrl.slice(1));
  return fs.existsSync(fullPath);
}

/** Đọc toàn bộ các nút bài viết/đề thi JSON (Static-First / SSG), sắp xếp mới nhất lên đầu. */
export function getAllPosts(): EditorialPost[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const files = fs
    .readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith(".json"));

  const posts: EditorialPost[] = [];
  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf-8");
      const parsed = JSON.parse(raw) as EditorialPost;
      if (parsed && parsed.slug && parsed.title) {
        posts.push(parsed);
      }
    } catch {
      // Bỏ qua file JSON lỗi cú pháp để không làm gãy build
    }
  }

  return posts.sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

export function getPostBySlug(slug: string): EditorialPost | null {
  const all = getAllPosts();
  return all.find((p) => p.slug === slug) ?? null;
}

export function getRelatedPosts(slug: string, limit = 4): EditorialPost[] {
  const all = getAllPosts();
  const current = all.find((p) => p.slug === slug);
  const others = all.filter((p) => p.slug !== slug);
  if (!current) return others.slice(0, limit);

  return others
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

export function formatViDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
