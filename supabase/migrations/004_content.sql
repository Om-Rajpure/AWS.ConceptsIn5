-- Migration: 004_content
-- Purpose: Immutable versioned concept content, ordered sections, typed blocks, references, provenance annotations, and workflow state-transition enforcement.

create table if not exists public.concept_versions (
  id uuid primary key default gen_random_uuid(),
  concept_id uuid not null references public.concepts(id) on delete restrict,
  version_number integer not null check (version_number >= 1),
  title_snapshot text not null check (char_length(trim(title_snapshot)) between 2 and 180),
  summary text null,
  understand_intro text null,
  revision_summary text null,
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
  change_summary text null,
  constraint concept_versions_concept_num_unique unique (concept_id, version_number)
);

create index if not exists idx_concept_versions_concept_status
  on public.concept_versions (concept_id, status);

create trigger trg_concept_versions_updated_at
before update on public.concept_versions
for each row execute function public.set_updated_at();

-- Add deferred FK from concepts.current_version_id -> concept_versions.id
alter table public.concepts
  add constraint concepts_current_version_fk
  foreign key (current_version_id)
  references public.concept_versions(id)
  on delete restrict;

create table if not exists public.content_sections (
  id uuid primary key default gen_random_uuid(),
  concept_version_id uuid not null references public.concept_versions(id) on delete cascade,
  section_key text not null check (section_key ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(trim(title)) between 1 and 180),
  mode_visibility text not null default 'both' check (mode_visibility in ('both', 'understand', 'revise')),
  sort_order integer not null check (sort_order >= 0),
  is_toc_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_sections_version_key_unique unique (concept_version_id, section_key),
  constraint content_sections_version_sort_unique unique (concept_version_id, sort_order)
);

create index if not exists idx_content_sections_version_sort
  on public.content_sections (concept_version_id, sort_order);

create trigger trg_content_sections_updated_at
before update on public.content_sections
for each row execute function public.set_updated_at();

create table if not exists public.content_blocks (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.content_sections(id) on delete cascade,
  block_type text not null check (
    block_type in (
      'paragraph',
      'heading',
      'list',
      'table',
      'image',
      'diagram',
      'callout',
      'analogy',
      'code',
      'related_links'
    )
  ),
  sort_order integer not null check (sort_order >= 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_blocks_section_sort_unique unique (section_id, sort_order)
);

create index if not exists idx_content_blocks_section_sort
  on public.content_blocks (section_id, sort_order);

create trigger trg_content_blocks_updated_at
before update on public.content_blocks
for each row execute function public.set_updated_at();

create table if not exists public.content_references (
  id uuid primary key default gen_random_uuid(),
  concept_version_id uuid not null references public.concept_versions(id) on delete cascade,
  reference_type text not null check (
    reference_type in ('user_supplied_document', 'official_aws_doc', 'tutorial', 'other')
  ),
  label text not null check (char_length(trim(label)) between 1 and 240),
  url text null check (url is null or url ~* '^https?://'),
  asset_id uuid null,
  reference_note text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_references_version_id
  on public.content_references (concept_version_id);

create table if not exists public.content_annotations (
  id uuid primary key default gen_random_uuid(),
  concept_version_id uuid not null references public.concept_versions(id) on delete cascade,
  content_block_id uuid null references public.content_blocks(id) on delete set null,
  category text not null check (category in ('reference_content', 'correction', 'additional_knowledge')),
  original_statement text null,
  explanation text not null check (char_length(trim(explanation)) >= 1),
  source_reference_id uuid null references public.content_references(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_annotations_version_id
  on public.content_annotations (concept_version_id);

-- Enforce legal concept_versions editorial state transitions and immutability of published versions
create or replace function public.enforce_concept_version_workflow()
returns trigger
language plpgsql
as $$
begin
  -- Published, superseded, and rejected snapshots cannot have their authored fields modified
  if old.status in ('published', 'superseded', 'rejected') then
    if old.status = 'published' and new.status = 'superseded' then
      -- Only transitioning published -> superseded is permitted while keeping content snapshot immutable
      if new.title_snapshot is distinct from old.title_snapshot
         or new.summary is distinct from old.summary
         or new.understand_intro is distinct from old.understand_intro
         or new.revision_summary is distinct from old.revision_summary
         or new.concept_id is distinct from old.concept_id
         or new.version_number is distinct from old.version_number then
        raise exception 'Published concept_version content is immutable.';
      end if;
      return new;
    end if;

    raise exception 'Cannot modify concept_version in immutable status: %', old.status;
  end if;

  -- Validate allowed workflow status transitions
  if new.status is distinct from old.status then
    if (old.status = 'draft' and new.status in ('in_review'))
       or (old.status = 'in_review' and new.status in ('approved', 'changes_requested', 'rejected'))
       or (old.status = 'changes_requested' and new.status in ('draft', 'in_review'))
       or (old.status = 'approved' and new.status in ('published', 'changes_requested', 'rejected')) then
      return new;
    else
      raise exception 'Invalid concept_version status transition from % to %', old.status, new.status;
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_concept_versions_workflow
before update on public.concept_versions
for each row execute function public.enforce_concept_version_workflow();

-- Prevent edits to sections or blocks belonging to non-editable concept_versions
create or replace function public.guard_editable_concept_version_children()
returns trigger
language plpgsql
as $$
declare
  v_version_id uuid;
  v_status text;
begin
  if tg_table_name = 'content_sections' then
    v_version_id := coalesce(new.concept_version_id, old.concept_version_id);
  elsif tg_table_name = 'content_blocks' then
    select cs.concept_version_id into v_version_id
    from public.content_sections cs
    where cs.id = coalesce(new.section_id, old.section_id);
  elsif tg_table_name in ('content_references', 'content_annotations') then
    v_version_id := coalesce(new.concept_version_id, old.concept_version_id);
  end if;

  select cv.status into v_status
  from public.concept_versions cv
  where cv.id = v_version_id;

  if v_status not in ('draft', 'changes_requested') then
    raise exception 'Cannot mutate % when parent concept_version status is %', tg_table_name, v_status;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger trg_content_sections_editable
before insert or update or delete on public.content_sections
for each row execute function public.guard_editable_concept_version_children();

create trigger trg_content_blocks_editable
before insert or update or delete on public.content_blocks
for each row execute function public.guard_editable_concept_version_children();

create trigger trg_content_references_editable
before insert or update or delete on public.content_references
for each row execute function public.guard_editable_concept_version_children();

create trigger trg_content_annotations_editable
before insert or update or delete on public.content_annotations
for each row execute function public.guard_editable_concept_version_children();
