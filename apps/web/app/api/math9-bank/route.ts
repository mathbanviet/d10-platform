import { NextResponse } from "next/server";
import { loadMath9Catalog } from "../../../lib/math9CatalogServer";
import { duocHienChoHS } from "../../../lib/schooli/tich-hop";

export const runtime = "nodejs";

/**
 * API chỉ đọc (Read-only) kho Toán 9 tĩnh từ packages/schooli/mau/.
 * - audience=student (mặc định): CHỈ trả câu đã duyệt (duocHienChoHS).
 * - audience=teacher_preview: trả thêm câu mẫu/chưa duyệt kèm nhãn rõ ràng để GV lọc, xem thử & nạp kiểm thử.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const audience = searchParams.get("audience") ?? "student";
  const nodeId = searchParams.get("nodeId") ?? "";
  const ts10 = searchParams.get("ts10") ?? "";
  const level = searchParams.get("level") ?? "";
  const loai = searchParams.get("loai") ?? "";

  const cat = loadMath9Catalog();
  const allQuestions = [...cat.sampleQuestions, ...cat.packageQuestions];

  let questions =
    audience === "teacher_preview"
      ? allQuestions
      : allQuestions.filter(duocHienChoHS);

  if (nodeId) {
    questions = questions.filter((q) => q.nhan.ma_nut === nodeId);
  }
  if (ts10) {
    questions = questions.filter((q) => q.nhan.dang_ts10 === ts10);
  }
  if (level) {
    questions = questions.filter((q) => q.nhan.muc_do === level);
  }
  if (loai) {
    questions = questions.filter((q) => q.loai === loai);
  }

  return NextResponse.json({
    audience,
    approvedCount: allQuestions.filter(duocHienChoHS).length,
    sampleCount: allQuestions.filter((q) => !duocHienChoHS(q)).length,
    nodes: cat.nodes,
    ts10Types: cat.ts10Types,
    errorCodes: cat.errorCodes,
    subTypes: cat.subTypes,
    bridges: cat.bridges,
    questions,
  });
}
