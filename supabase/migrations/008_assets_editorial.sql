-- Migration: 008_assets_editorial
-- Purpose: Media asset metadata, content associations, editorial reviews, append-only audit log, and transactional publishing RPCs.

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid null references auth.users(id) on delete set null,
  bucket_name text not null check (bucket_name in ('public-learning-assets', 'private-source-material')),
  object_path text not null,
  asset_type text not null check (asset_type in ('image', 'diagram', 'pdf', 'audio', 'other')),
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 20971520),
  original_filename text null,
  alt_text text null,
  visibility text not null check (visibility in ('public', 'private')),
  checksum text null,
  created_at timestamptz not null default now(),
  constraint media_assets_bucket_path_unique unique (bucket_name, object_path),
  constraint media_assets_bucket_visibility_check check (
    (bucket_name = 'public-learning-assets' and visibility = 'public')
    or (bucket_name = 'private-source-material' and visibility = 'private')
  )
);

create index if not exists idx_media_assets_uploaded_created
  on public.media_assets (uploaded_by, created_at desc);

alter table public.profiles
  add constraint profiles_avatar_asset_fk
  foreign key (avatar_asset_id)
  references public.media_assets(id)
  on delete set null;

alter table public.content_references
  add constraint content_references_asset_fk
  foreign key (asset_id)
  references public.media_assets(id)
  on delete set null;

create table if not exists public.content_asset_map (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.media_assets(id) on delete restrict,
  content_block_id uuid null references public.content_blocks(id) on delete cascade,
  concept_version_id uuid null references public.concept_versions(id) on delete cascade,
  usage_role text not null check (usage_role in ('hero', 'inline_image', 'diagram', 'attachment', 'audio', 'reference')),
  created_at timestamptz not null default now(),
  constraint content_asset_map_single_target_check check (
    num_nonnulls(content_block_id, concept_version_id) = 1
  )
);

create table if not exists public.content_reviews (
  id uuid primary key default gen_random_uuid(),
  concept_version_id uuid not null references public.concept_versions(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (decision in ('approved', 'changes_requested', 'rejected')),
  review_notes text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_reviews_version_id
  on public.content_reviews (concept_version_id, created_at desc);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid null references auth.users(id) on delete set null,
  action text not null check (char_length(trim(action)) between 2 and 120),
  entity_type text not null check (char_length(trim(entity_type)) between 2 and 80),
  entity_id uuid null,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_events_actor_created
  on public.audit_events (actor_user_id, created_at desc);
create index if not exists idx_audit_events_entity
  on public.audit_events (entity_type, entity_id);

-- Enforce append-only semantics on audit_events
create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_events is append-only and cannot be modified or deleted.';
end;
$$;

create trigger trg_audit_events_immutable
before update or delete on public.audit_events
for each row execute function public.prevent_audit_mutation();

-- Transactional RPC: Publish an approved concept version
create or replace function public.publish_concept_version(
  p_version_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_version record;
  v_prev_version_id uuid;
  v_section_count integer;
  v_block_count integer;
  v_now timestamptz := now();
begin
  if not public.is_publisher_or_above(p_actor_id) then
    raise exception 'FORBIDDEN: Only publisher or admin roles can publish concept versions.';
  end if;

  select * into v_version
  from public.concept_versions
  where id = p_version_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Concept version not found.';
  end if;

  if v_version.status <> 'approved' then
    raise exception 'CONFLICT: Concept version must be approved before publishing (current status: %).', v_version.status;
  end if;

  select count(*) into v_section_count
  from public.content_sections
  where concept_version_id = p_version_id;

  if v_section_count = 0 then
    raise exception 'UNPROCESSABLE_ENTITY: Cannot publish concept version without at least one content section.';
  end if;

  select count(*) into v_block_count
  from public.content_blocks cb
  join public.content_sections cs on cs.id = cb.section_id
  where cs.concept_version_id = p_version_id;

  if v_block_count = 0 then
    raise exception 'UNPROCESSABLE_ENTITY: Cannot publish concept version without content blocks.';
  end if;

  select current_version_id into v_prev_version_id
  from public.concepts
  where id = v_version.concept_id
  for update;

  if v_prev_version_id is not null and v_prev_version_id <> p_version_id then
    update public.concept_versions
    set status = 'superseded'
    where id = v_prev_version_id
      and status = 'published';
  end if;

  update public.concept_versions
  set status = 'published',
      published_by = p_actor_id,
      published_at = v_now
  where id = p_version_id;

  update public.concepts
  set status = 'published',
      title = v_version.title_snapshot,
      current_version_id = p_version_id
  where id = v_version.concept_id;

  insert into public.audit_events (actor_user_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id,
    'concept.published',
    'concept_version',
    p_version_id,
    jsonb_build_object(
      'conceptId', v_version.concept_id,
      'versionNumber', v_version.version_number,
      'previousVersionId', v_prev_version_id
    )
  );

  return jsonb_build_object(
    'conceptId', v_version.concept_id,
    'versionId', p_version_id,
    'versionNumber', v_version.version_number,
    'status', 'published',
    'publishedAt', v_now
  );
end;
$$;

-- Transactional RPC: Publish a validated question version
create or replace function public.publish_question_version(
  p_version_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_qv record;
  v_q record;
  v_option_count integer;
  v_correct_count integer;
  v_prev_version_id uuid;
  v_now timestamptz := now();
begin
  if not public.is_publisher_or_above(p_actor_id) then
    raise exception 'FORBIDDEN: Only publisher or admin roles can publish questions.';
  end if;

  select * into v_qv
  from public.question_versions
  where id = p_version_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Question version not found.';
  end if;

  if v_qv.status not in ('approved', 'in_review') then
    raise exception 'CONFLICT: Question version must be in_review or approved before publishing (current status: %).', v_qv.status;
  end if;

  if char_length(trim(coalesce(v_qv.explanation, ''))) < 5 then
    raise exception 'UNPROCESSABLE_ENTITY: Published questions require an explanation.';
  end if;

  select * into v_q
  from public.questions
  where id = v_qv.question_id
  for update;

  select count(*), count(*) filter (where is_correct)
  into v_option_count, v_correct_count
  from public.question_options
  where question_version_id = p_version_id;

  if v_option_count < 2 then
    raise exception 'UNPROCESSABLE_ENTITY: Published questions require at least 2 options.';
  end if;

  if v_q.question_type = 'mcq_single' and v_correct_count <> 1 then
    raise exception 'UNPROCESSABLE_ENTITY: MCQ single-select questions require exactly 1 correct option.';
  end if;

  if v_q.question_type = 'msq_multiple' and v_correct_count < 1 then
    raise exception 'UNPROCESSABLE_ENTITY: MSQ multi-select questions require at least 1 correct option.';
  end if;

  v_prev_version_id := v_q.current_version_id;
  if v_prev_version_id is not null and v_prev_version_id <> p_version_id then
    update public.question_versions
    set status = 'superseded'
    where id = v_prev_version_id
      and status = 'published';
  end if;

  -- If in_review, transition to approved then published to satisfy workflow trigger
  if v_qv.status = 'in_review' then
    update public.question_versions
    set status = 'approved',
        reviewed_by = p_actor_id
    where id = p_version_id;
  end if;

  update public.question_versions
  set status = 'published',
      published_by = p_actor_id,
      published_at = v_now
  where id = p_version_id;

  update public.questions
  set status = 'published',
      current_version_id = p_version_id
  where id = v_qv.question_id;

  insert into public.audit_events (actor_user_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id,
    'question.published',
    'question_version',
    p_version_id,
    jsonb_build_object(
      'questionId', v_qv.question_id,
      'versionNumber', v_qv.version_number,
      'previousVersionId', v_prev_version_id
    )
  );

  return jsonb_build_object(
    'questionId', v_qv.question_id,
    'versionId', p_version_id,
    'versionNumber', v_qv.version_number,
    'status', 'published',
    'publishedAt', v_now
  );
end;
$$;

revoke all on function public.publish_concept_version(uuid, uuid) from public;
revoke all on function public.publish_question_version(uuid, uuid) from public;
grant execute on function public.publish_concept_version(uuid, uuid) to service_role;
grant execute on function public.publish_question_version(uuid, uuid) to service_role;
