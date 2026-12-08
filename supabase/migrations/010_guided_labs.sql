-- Migration: 010_guided_labs
-- Purpose: Guided hands-on AWS lab metadata, ordered instructional steps, learner attempt/step progress tracking, and RLS policies.
-- Additive migration planned in Database_Design_v1.0.docx (Phase 6).

create table if not exists public.labs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(trim(title)) between 3 and 180),
  summary text not null check (char_length(trim(summary)) >= 10),
  path_slug text not null default 'aws-cloud-practitioner-clf-c02',
  domain_id uuid null references public.domains(id) on delete set null,
  topic_id uuid null references public.topics(id) on delete set null,
  related_concept_slug text null,
  aws_services jsonb not null default '[]'::jsonb check (jsonb_typeof(aws_services) = 'array'),
  required_resources jsonb not null default '[]'::jsonb check (jsonb_typeof(required_resources) = 'array'),
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  estimated_minutes integer not null check (estimated_minutes > 0 and estimated_minutes <= 300),
  verification_status text not null default 'draft_pending_lab_test' check (
    verification_status in ('verified_tested', 'verified_reference_pending_lab_test', 'draft_pending_lab_test')
  ),
  verification_note text null,
  cost_warning jsonb not null default '{}'::jsonb check (jsonb_typeof(cost_warning) = 'object'),
  safety_rules jsonb not null default '[]'::jsonb check (jsonb_typeof(safety_rules) = 'array'),
  learning_objectives jsonb not null default '[]'::jsonb check (jsonb_typeof(learning_objectives) = 'array'),
  prerequisites jsonb not null default '[]'::jsonb check (jsonb_typeof(prerequisites) = 'array'),
  diagram_id text null,
  troubleshooting jsonb not null default '[]'::jsonb check (jsonb_typeof(troubleshooting) = 'array'),
  cleanup_checklist jsonb not null default '[]'::jsonb check (jsonb_typeof(cleanup_checklist) = 'array'),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved', 'published', 'retired')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_labs_status_sort
  on public.labs (status, sort_order);

create trigger trg_labs_updated_at
before update on public.labs
for each row execute function public.set_updated_at();

create table if not exists public.lab_steps (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  step_number integer not null check (step_number >= 1),
  step_key text not null check (step_key ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(trim(title)) between 2 and 180),
  what_to_do text not null check (char_length(trim(what_to_do)) >= 5),
  where_to_do_it text not null check (char_length(trim(where_to_do_it)) >= 3),
  why_it_matters text not null check (char_length(trim(why_it_matters)) >= 5),
  how_to_verify text not null check (char_length(trim(how_to_verify)) >= 5),
  commands jsonb not null default '[]'::jsonb check (jsonb_typeof(commands) = 'array'),
  expected_outcome text not null check (char_length(trim(expected_outcome)) >= 5),
  warning_note text null,
  sort_order integer not null check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lab_steps_lab_num_unique unique (lab_id, step_number),
  constraint lab_steps_lab_key_unique unique (lab_id, step_key)
);

create index if not exists idx_lab_steps_lab_sort
  on public.lab_steps (lab_id, sort_order);

create trigger trg_lab_steps_updated_at
before update on public.lab_steps
for each row execute function public.set_updated_at();

create table if not exists public.lab_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lab_id uuid not null references public.labs(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  current_step_number integer not null default 1 check (current_step_number >= 1),
  completed_step_numbers jsonb not null default '[]'::jsonb check (jsonb_typeof(completed_step_numbers) = 'array'),
  checked_cleanup_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(checked_cleanup_ids) = 'array'),
  started_at timestamptz null,
  completed_at timestamptz null,
  last_viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lab_attempts_user_lab_unique unique (user_id, lab_id)
);

create index if not exists idx_lab_attempts_user_viewed
  on public.lab_attempts (user_id, status, last_viewed_at desc);

create trigger trg_lab_attempts_updated_at
before update on public.lab_attempts
for each row execute function public.set_updated_at();

-- Enable strict Row Level Security
alter table public.labs enable row level security;
alter table public.lab_steps enable row level security;
alter table public.lab_attempts enable row level security;

-- Published labs & steps are readable publicly; draft/review writes are editor+/publisher+ only
create policy "public read published labs"
on public.labs for select to anon, authenticated
using (
  status = 'published'
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors and publishers manage labs"
on public.labs for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (
  public.is_publisher_or_above((select auth.uid()))
  or (public.is_editor_or_above((select auth.uid())) and status in ('draft', 'in_review'))
);

create policy "public read published lab_steps"
on public.lab_steps for select to anon, authenticated
using (
  exists (
    select 1 from public.labs l
    where l.id = lab_id and l.status = 'published'
  )
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage lab_steps"
on public.lab_steps for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

-- Strict learner ownership on lab_attempts
create policy "learners manage own lab_attempts"
on public.lab_attempts for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
