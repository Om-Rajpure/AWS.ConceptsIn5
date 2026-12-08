-- Migration: 007_learner_data
-- Purpose: Private learner concept progress, topic progress, and bookmarks.

create table if not exists public.concept_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id uuid not null references public.concepts(id) on delete restrict,
  last_seen_version_id uuid null references public.concept_versions(id) on delete set null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  last_section_id uuid null references public.content_sections(id) on delete set null,
  started_at timestamptz null,
  completed_at timestamptz null,
  last_viewed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint concept_progress_user_concept_unique unique (user_id, concept_id)
);

create index if not exists idx_concept_progress_user_status_viewed
  on public.concept_progress (user_id, status, last_viewed_at desc);

create trigger trg_concept_progress_updated_at
before update on public.concept_progress
for each row execute function public.set_updated_at();

create table if not exists public.topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete restrict,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topic_progress_user_topic_unique unique (user_id, topic_id)
);

create trigger trg_topic_progress_updated_at
before update on public.topic_progress
for each row execute function public.set_updated_at();

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('concept', 'question')),
  concept_id uuid null references public.concepts(id) on delete cascade,
  question_id uuid null references public.questions(id) on delete cascade,
  note text null check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  constraint bookmarks_target_match_check check (
    (target_type = 'concept' and concept_id is not null and question_id is null)
    or (target_type = 'question' and question_id is not null and concept_id is null)
  )
);

create index if not exists idx_bookmarks_user_created
  on public.bookmarks (user_id, created_at desc);

create unique index if not exists bookmarks_user_concept_unique
  on public.bookmarks (user_id, concept_id)
  where concept_id is not null;

create unique index if not exists bookmarks_user_question_unique
  on public.bookmarks (user_id, question_id)
  where question_id is not null;
