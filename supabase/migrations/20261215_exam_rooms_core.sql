-- Migration: Teacher 6-Digit Exam Rooms & Deterministic Grading Submissions (ACID)
-- Hỗ trợ tạo phòng thi mã 6 số, chấm thi tự động, theo dõi chuyển tab và báo cáo lỗ hổng kiến thức

create table if not exists public.d10_exam_rooms (
  room_code text primary key check (room_code ~ '^[0-9]{6}$'),
  title text not null,
  teacher_name text not null default 'Giáo viên Điểm 10+',
  subject text not null default 'Toán học',
  grade text not null default 'Lớp 9',
  duration_minutes integer not null default 15 check (duration_minutes between 1 and 180),
  shuffle_questions boolean not null default false,
  anti_cheat_tab_alert boolean not null default true,
  questions_json jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.d10_exam_submissions (
  id uuid primary key default gen_random_uuid(),
  submission_id text not null unique,
  room_code text not null references public.d10_exam_rooms(room_code) on delete cascade,
  student_name text not null,
  student_class text not null default '',
  answers_json jsonb not null,
  correct_count integer not null check (correct_count >= 0),
  total_questions integer not null check (total_questions > 0),
  score_10 numeric(5,2) not null check (score_10 >= 0 and score_10 <= 10),
  elapsed_seconds integer not null default 0,
  tab_switches integer not null default 0,
  wrong_question_ids jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_d10_exam_submissions_room_time
  on public.d10_exam_submissions (room_code, submitted_at desc);

alter table public.d10_exam_rooms enable row level security;
alter table public.d10_exam_submissions enable row level security;
