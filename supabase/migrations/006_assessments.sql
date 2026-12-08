-- Migration: 006_assessments
-- Purpose: Practice sessions (extensible for future mock mode), snapshotted session questions, responses, and normalized option selections.

create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_type text not null default 'practice' check (session_type in ('practice', 'mock')),
  selection_type text not null check (selection_type in ('topic', 'domain', 'mixed', 'custom')),
  topic_id uuid null references public.topics(id) on delete set null,
  domain_id uuid null references public.domains(id) on delete set null,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'abandoned', 'expired')),
  question_count integer not null check (question_count > 0 and question_count <= 100),
  started_at timestamptz not null default now(),
  submitted_at timestamptz null,
  score_raw integer null check (score_raw is null or score_raw >= 0),
  score_percent numeric(5,2) null check (score_percent is null or (score_percent >= 0 and score_percent <= 100)),
  duration_seconds integer null check (duration_seconds is null or duration_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_practice_sessions_user_started
  on public.practice_sessions (user_id, started_at desc);
create index if not exists idx_practice_sessions_user_status
  on public.practice_sessions (user_id, status);

create trigger trg_practice_sessions_updated_at
before update on public.practice_sessions
for each row execute function public.set_updated_at();

create table if not exists public.practice_session_questions (
  session_id uuid not null references public.practice_sessions(id) on delete cascade,
  question_version_id uuid not null references public.question_versions(id) on delete restrict,
  sort_order integer not null check (sort_order >= 0),
  marked_for_review boolean not null default false,
  primary key (session_id, question_version_id),
  constraint practice_session_questions_sort_unique unique (session_id, sort_order)
);

create table if not exists public.practice_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.practice_sessions(id) on delete cascade,
  question_version_id uuid not null references public.question_versions(id) on delete restrict,
  is_correct boolean null,
  answered_at timestamptz null,
  time_spent_seconds integer null check (time_spent_seconds is null or time_spent_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint practice_responses_session_question_unique unique (session_id, question_version_id)
);

create index if not exists idx_practice_responses_session_id
  on public.practice_responses (session_id);
create index if not exists idx_practice_responses_question_version_id
  on public.practice_responses (question_version_id);

create trigger trg_practice_responses_updated_at
before update on public.practice_responses
for each row execute function public.set_updated_at();

create table if not exists public.practice_response_options (
  response_id uuid not null references public.practice_responses(id) on delete cascade,
  option_id uuid not null references public.question_options(id) on delete restrict,
  primary key (response_id, option_id)
);

-- Prevent modifying responses after session reaches terminal state
create or replace function public.guard_practice_session_mutable()
returns trigger
language plpgsql
as $$
declare
  v_session_status text;
begin
  select ps.status into v_session_status
  from public.practice_sessions ps
  where ps.id = coalesce(new.session_id, old.session_id);

  if v_session_status <> 'in_progress' then
    raise exception 'Cannot modify responses for terminal practice session (status: %)', v_session_status;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger trg_practice_responses_mutable
before insert or update or delete on public.practice_responses
for each row execute function public.guard_practice_session_mutable();
