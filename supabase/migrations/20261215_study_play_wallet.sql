-- Migration: Study-to-Play Shared Wallet & Immutable Reward Ledger (ACID Idempotency)
-- Kết nối kết quả học tập (/practice, iChat Quiz, /tri-thuc, /daily-streak) với Ví chung Games D10hub

create table if not exists public.d10_player_wallets (
  id uuid primary key default gen_random_uuid(),
  player_key text not null unique,
  coins integer not null default 280 check (coins >= 0),
  gems integer not null default 25 check (gems >= 0),
  pass_xp integer not null default 90 check (pass_xp >= 0),
  streak_days integer not null default 3 check (streak_days >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.d10_study_reward_ledger (
  id uuid primary key default gen_random_uuid(),
  player_key text not null,
  reward_key text not null,
  source text not null check (source in ('practice', 'ichat_quiz', 'knowledge_quiz', 'daily_streak')),
  label text not null,
  coins integer not null default 0 check (coins >= 0),
  pass_xp integer not null default 0 check (pass_xp >= 0),
  gems integer not null default 0 check (gems >= 0),
  created_at timestamptz not null default now(),
  constraint uq_d10_study_reward_once unique (player_key, reward_key)
);

create index if not exists idx_d10_study_ledger_player_created
  on public.d10_study_reward_ledger (player_key, created_at desc);

alter table public.d10_player_wallets enable row level security;
alter table public.d10_study_reward_ledger enable row level security;
