-- Migration: 005_question_bank
-- Purpose: Question identities, immutable question versions, answer options, topic mappings, and publishing invariants.

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  question_code text null unique check (question_code is null or char_length(trim(question_code)) <= 64),
  question_type text not null check (question_type in ('mcq_single', 'msq_multiple')),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published', 'retired')),
  created_by uuid not null references auth.users(id) on delete restrict,
  current_version_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_questions_status on public.questions (status);

create trigger trg_questions_updated_at
before update on public.questions
for each row execute function public.set_updated_at();

create table if not exists public.question_versions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete restrict,
  version_number integer not null check (version_number >= 1),
  stem text not null check (char_length(trim(stem)) >= 5),
  scenario_context text null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  explanation text not null default '',
  exam_domain_tag text null,
  source_note text null,
  is_original_practice boolean not null default true check (is_original_practice = true),
  status text not null default 'draft' check (
    status in (
      'draft',
      'in_review',
      'approved',
      'changes_requested',
      'published',
      'superseded',
      'rejected'
    )
  ),
  created_by uuid not null references auth.users(id) on delete restrict,
  reviewed_by uuid null references auth.users(id) on delete set null,
  published_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz null,
  constraint question_versions_q_num_unique unique (question_id, version_number)
);

create index if not exists idx_question_versions_status_difficulty
  on public.question_versions (status, difficulty);

create trigger trg_question_versions_updated_at
before update on public.question_versions
for each row execute function public.set_updated_at();

alter table public.questions
  add constraint questions_current_version_fk
  foreign key (current_version_id)
  references public.question_versions(id)
  on delete restrict;

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_version_id uuid not null references public.question_versions(id) on delete cascade,
  option_key text not null check (option_key ~ '^[A-F]$'),
  option_text text not null check (char_length(trim(option_text)) >= 1),
  is_correct boolean not null default false,
  option_explanation text null,
  sort_order integer not null check (sort_order >= 0),
  constraint question_options_version_key_unique unique (question_version_id, option_key),
  constraint question_options_version_sort_unique unique (question_version_id, sort_order)
);

create index if not exists idx_question_options_version_sort
  on public.question_options (question_version_id, sort_order);

create table if not exists public.question_topic_map (
  question_id uuid not null references public.questions(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete restrict,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (question_id, topic_id)
);

create index if not exists idx_question_topic_map_topic
  on public.question_topic_map (topic_id);

-- Enforce question_versions workflow transitions and immutability
create or replace function public.enforce_question_version_workflow()
returns trigger
language plpgsql
as $$
begin
  if old.status in ('published', 'superseded', 'rejected') then
    if old.status = 'published' and new.status = 'superseded' then
      if new.stem is distinct from old.stem
         or new.scenario_context is distinct from old.scenario_context
         or new.difficulty is distinct from old.difficulty
         or new.explanation is distinct from old.explanation
         or new.question_id is distinct from old.question_id
         or new.version_number is distinct from old.version_number then
        raise exception 'Published question_version content is immutable.';
      end if;
      return new;
    end if;

    raise exception 'Cannot modify question_version in immutable status: %', old.status;
  end if;

  if new.status is distinct from old.status then
    if (old.status = 'draft' and new.status in ('in_review', 'approved'))
       or (old.status = 'in_review' and new.status in ('approved', 'changes_requested', 'rejected'))
       or (old.status = 'changes_requested' and new.status in ('draft', 'in_review'))
       or (old.status = 'approved' and new.status in ('published', 'changes_requested', 'rejected')) then
      return new;
    else
      raise exception 'Invalid question_version status transition from % to %', old.status, new.status;
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_question_versions_workflow
before update on public.question_versions
for each row execute function public.enforce_question_version_workflow();

create or replace function public.guard_editable_question_options()
returns trigger
language plpgsql
as $$
declare
  v_status text;
begin
  select qv.status into v_status
  from public.question_versions qv
  where qv.id = coalesce(new.question_version_id, old.question_version_id);

  if v_status not in ('draft', 'changes_requested') then
    raise exception 'Cannot mutate question_options when question_version status is %', v_status;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger trg_question_options_editable
before insert or update or delete on public.question_options
for each row execute function public.guard_editable_question_options();
