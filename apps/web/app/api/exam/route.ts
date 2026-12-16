import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import {
  gradeExamSubmission,
  redactRoomForStudent,
  type ExamQuestion,
  type ExamRoom,
  type ExamSubmission,
} from "../../../lib/examEngine";

export const runtime = "nodejs";

// ============================================================================
// SERVER-SIDE EXAM STORE & ENCRYPTED TOKEN (ACID BOUNDARY — RANH GIỚI 1)
// - Bản đề đầy đủ (có đáp án, lời giải, hình lời giải) CHỈ ở phía máy chủ.
// - Trình duyệt học sinh chỉ nhận redactRoomForStudent(room) (gọi banGuiHS).
// - Token mã hóa AES-256-GCM nén bằng fflate giúp giữ đề an toàn qua serverless
//   cold-start mà học sinh không thể giải mã xem đáp án ở DevTools hay URL.
// ============================================================================

const serverRooms = new Map<string, ExamRoom>();
const serverSubmissions = new Map<string, ExamSubmission[]>();

function getServerKey(): Buffer {
  const seed =
    process.env.EXAM_SERVER_SECRET ||
    process.env.GEMINI_API_KEY ||
    "d10hub-schooli-exam-server-key-v1-acid";
  return createHash("sha256").update(seed).digest();
}

function sealRoomToken(room: ExamRoom): string {
  const key = getServerKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const compressed = deflateSync(strToU8(JSON.stringify(room)), { level: 6 });
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(compressed)),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function unsealRoomToken(token: string): ExamRoom | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const data = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", getServerKey(), iv);
    decipher.setAuthTag(tag);
    const compressed = Buffer.concat([decipher.update(data), decipher.final()]);
    const json = strFromU8(inflateSync(new Uint8Array(compressed)));
    const parsed = JSON.parse(json) as ExamRoom;
    if (parsed && typeof parsed.code === "string" && Array.isArray(parsed.questions)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function resolveFullRoom(code: string, serverToken?: string): ExamRoom | null {
  const cleanCode = code.replace(/\D+/g, "").slice(0, 6);
  const mem = cleanCode ? serverRooms.get(cleanCode) : undefined;
  if (mem) return mem;
  if (serverToken) {
    const unsealed = unsealRoomToken(serverToken);
    if (unsealed) {
      serverRooms.set(unsealed.code, unsealed);
      return unsealed;
    }
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") ?? "").replace(/\D+/g, "").slice(0, 6);
  const token = searchParams.get("token") ?? undefined;
  const view = searchParams.get("view") ?? "student";

  if (view === "report") {
    if (code.length !== 6) {
      return NextResponse.json({ error: "Mã phòng thi không hợp lệ." }, { status: 400 });
    }
    const submissions = serverSubmissions.get(code) ?? [];
    return NextResponse.json({ roomCode: code, submissions });
  }

  const room = resolveFullRoom(code, token);
  if (!room) {
    return NextResponse.json(
      { error: "Không tìm thấy phòng thi trên máy chủ." },
      { status: 404 }
    );
  }

  // CHỈ TRẢ BẢN ĐÃ GIẤU ĐÁP ÁN & LỜI GIẢI & HÌNH LỜI GIẢI (banGuiHS)
  const safeRoom = redactRoomForStudent(room);
  return NextResponse.json({
    room: {
      ...safeRoom,
      serverToken: token ?? sealRoomToken(room),
    },
  });
}

interface CreateRoomPayload {
  action: "create_room";
  room: ExamRoom;
}

interface GradePayload {
  action: "grade";
  roomCode: string;
  serverToken?: string;
  studentName: string;
  studentClass: string;
  answers: Record<string, string | number>;
  elapsedSeconds: number;
  tabSwitches: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateRoomPayload | GradePayload;

    if (body.action === "create_room") {
      const room = body.room;
      if (
        !room ||
        typeof room.code !== "string" ||
        !Array.isArray(room.questions) ||
        room.questions.length === 0
      ) {
        return NextResponse.json(
          { error: "Đề thi cần có mã phòng và ít nhất 1 câu hỏi." },
          { status: 400 }
        );
      }

      const fullRoom: ExamRoom = {
        ...room,
        revealAfterSubmit: room.revealAfterSubmit ?? true,
        serverToken: undefined,
      };
      serverRooms.set(fullRoom.code, fullRoom);
      const serverToken = sealRoomToken(fullRoom);
      const studentRoom = redactRoomForStudent(fullRoom);

      return NextResponse.json({
        code: fullRoom.code,
        serverToken,
        studentRoom: { ...studentRoom, serverToken },
      });
    }

    if (body.action === "grade") {
      const fullRoom = resolveFullRoom(body.roomCode, body.serverToken);
      if (!fullRoom) {
        return NextResponse.json(
          {
            error:
              "Không tìm thấy dữ liệu đáp án phòng thi trên máy chủ. Hãy mở lại link phòng thi thầy/cô gửi.",
          },
          { status: 404 }
        );
      }

      const submission = gradeExamSubmission({
        room: fullRoom,
        studentName: body.studentName,
        studentClass: body.studentClass,
        answers: body.answers ?? {},
        elapsedSeconds: Number(body.elapsedSeconds) || 1,
        tabSwitches: Number(body.tabSwitches) || 0,
      });

      const list = serverSubmissions.get(fullRoom.code) ?? [];
      serverSubmissions.set(fullRoom.code, [submission, ...list].slice(0, 300));

      // Chỉ gửi đáp án, lời giải và hình lời giải nếu GV bật revealAfterSubmit
      const reveal = fullRoom.revealAfterSubmit !== false;
      const revealedQuestions: ExamQuestion[] | null = reveal
        ? fullRoom.questions
        : null;

      return NextResponse.json({
        submission,
        revealed: reveal,
        revealedQuestions,
      });
    }

    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Lỗi xử lý dữ liệu phòng thi trên máy chủ." },
      { status: 500 }
    );
  }
}
