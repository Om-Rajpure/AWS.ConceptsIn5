-- Migration: 009_rls_policies
-- Purpose: Enable Row Level Security on every exposed table, protect question answer keys, enforce editorial separation, and define Storage bucket policies.

-- 1. Enable RLS across all application tables
alter table public.api_idempotency_keys enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.certification_paths enable row level security;
alter table public.domains enable row level security;
alter table public.topics enable row level security;
alter table public.concepts enable row level security;
alter table public.topic_concepts enable row level security;
alter table public.concept_versions enable row level security;
alter table public.content_sections enable row level security;
alter table public.content_blocks enable row level security;
alter table public.content_references enable row level security;
alter table public.content_annotations enable row level security;
alter table public.questions enable row level security;
alter table public.question_versions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_topic_map enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.practice_session_questions enable row level security;
alter table public.practice_responses enable row level security;
alter table public.practice_response_options enable row level security;
alter table public.concept_progress enable row level security;
alter table public.topic_progress enable row level security;
alter table public.bookmarks enable row level security;
alter table public.media_assets enable row level security;
alter table public.content_asset_map enable row level security;
alter table public.content_reviews enable row level security;
alter table public.audit_events enable row level security;

-- 2. api_idempotency_keys: actor can only read/insert own keys (primarily managed server-side)
create policy "users read own idempotency keys"
on public.api_idempotency_keys for select to authenticated
using (actor_user_id = (select auth.uid()));

-- 3. profiles: users read/update only their own display fields
create policy "users read own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_admin((select auth.uid())));

create policy "users update own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- 4. user_roles: user can read own roles; ONLY admin can insert/update/delete roles
create policy "users read own roles"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or public.is_admin((select auth.uid())));

create policy "admins manage user roles"
on public.user_roles for all to authenticated
using (public.is_admin((select auth.uid())))
with check (public.is_admin((select auth.uid())));

-- 5. Learning structure: public reads ONLY published records; editor+ reads all; publisher/admin manages taxonomy
create policy "public read published paths"
on public.certification_paths for select to anon, authenticated
using (status = 'published' or public.is_editor_or_above((select auth.uid())));

create policy "publishers manage paths"
on public.certification_paths for all to authenticated
using (public.is_publisher_or_above((select auth.uid())))
with check (public.is_publisher_or_above((select auth.uid())));

create policy "public read published domains"
on public.domains for select to anon, authenticated
using (
  (status = 'published' and exists (
    select 1 from public.certification_paths cp where cp.id = path_id and cp.status = 'published'
  ))
  or public.is_editor_or_above((select auth.uid()))
);

create policy "publishers manage domains"
on public.domains for all to authenticated
using (public.is_publisher_or_above((select auth.uid())))
with check (public.is_publisher_or_above((select auth.uid())));

create policy "public read published topics"
on public.topics for select to anon, authenticated
using (
  (status = 'published' and exists (
    select 1 from public.domains d
    join public.certification_paths cp on cp.id = d.path_id
    where d.id = domain_id and d.status = 'published' and cp.status = 'published'
  ))
  or public.is_editor_or_above((select auth.uid()))
);

create policy "publishers manage topics"
on public.topics for all to authenticated
using (public.is_publisher_or_above((select auth.uid())))
with check (public.is_publisher_or_above((select auth.uid())));

create policy "public read published concepts"
on public.concepts for select to anon, authenticated
using (
  (status = 'published' and current_version_id is not null)
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors insert concepts"
on public.concepts for insert to authenticated
with check (public.is_editor_or_above((select auth.uid())));

create policy "editors update draft concepts"
on public.concepts for update to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (
  public.is_publisher_or_above((select auth.uid()))
  or (public.is_editor_or_above((select auth.uid())) and status = 'draft')
);

create policy "public read published topic_concepts"
on public.topic_concepts for select to anon, authenticated
using (
  (exists (select 1 from public.topics t where t.id = topic_id and t.status = 'published')
   and exists (select 1 from public.concepts c where c.id = concept_id and c.status = 'published'))
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage topic_concepts"
on public.topic_concepts for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

-- 6. Versioned concept content: public reads ONLY current published version
create policy "public read current published concept_versions"
on public.concept_versions for select to anon, authenticated
using (
  (status = 'published' and exists (
    select 1 from public.concepts c where c.id = concept_id and c.status = 'published' and c.current_version_id = id
  ))
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors insert concept_versions"
on public.concept_versions for insert to authenticated
with check (public.is_editor_or_above((select auth.uid())) and status = 'draft');

-- Editors can only update drafts into draft/in_review; ONLY publisher/admin can approve/publish/reject
create policy "editors update own or assigned drafts"
on public.concept_versions for update to authenticated
using (
  public.is_publisher_or_above((select auth.uid()))
  or (public.is_editor_or_above((select auth.uid())) and status in ('draft', 'changes_requested'))
)
with check (
  public.is_publisher_or_above((select auth.uid()))
  or (public.is_editor_or_above((select auth.uid())) and status in ('draft', 'in_review'))
);

create policy "public read published content_sections"
on public.content_sections for select to anon, authenticated
using (
  exists (
    select 1 from public.concept_versions cv
    join public.concepts c on c.id = cv.concept_id
    where cv.id = concept_version_id
      and cv.status = 'published'
      and c.status = 'published'
      and c.current_version_id = cv.id
  )
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage draft content_sections"
on public.content_sections for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

create policy "public read published content_blocks"
on public.content_blocks for select to anon, authenticated
using (
  exists (
    select 1 from public.content_sections cs
    join public.concept_versions cv on cv.id = cs.concept_version_id
    join public.concepts c on c.id = cv.concept_id
    where cs.id = section_id
      and cv.status = 'published'
      and c.status = 'published'
      and c.current_version_id = cv.id
  )
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage draft content_blocks"
on public.content_blocks for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

-- Private user-supplied references remain invisible to public readers
create policy "public read non-private published content_references"
on public.content_references for select to anon, authenticated
using (
  (reference_type <> 'user_supplied_document' and exists (
    select 1 from public.concept_versions cv
    join public.concepts c on c.id = cv.concept_id
    where cv.id = concept_version_id
      and cv.status = 'published'
      and c.status = 'published'
      and c.current_version_id = cv.id
  ))
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage content_references"
on public.content_references for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

-- Editorial annotations are internal editorial records (editor+ only)
create policy "editors manage content_annotations"
on public.content_annotations for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

-- 7. Question bank & answer-key protection
-- CRITICAL: Restrict direct SELECT on question_options and question_versions to editor+ so learners cannot query is_correct or unpublished explanations directly.
create policy "editors read and manage questions"
on public.questions for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (
  public.is_publisher_or_above((select auth.uid()))
  or (public.is_editor_or_above((select auth.uid())) and status in ('draft', 'in_review'))
);

create policy "editors read and manage question_versions"
on public.question_versions for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (
  public.is_publisher_or_above((select auth.uid()))
  or (public.is_editor_or_above((select auth.uid())) and status in ('draft', 'in_review'))
);

create policy "editors read and manage question_options"
on public.question_options for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

create policy "public read published question_topic_map"
on public.question_topic_map for select to anon, authenticated
using (
  exists (select 1 from public.questions q where q.id = question_id and q.status = 'published')
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage question_topic_map"
on public.question_topic_map for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

-- Safe read-only view exposing ONLY published question stems & options without answer keys or explanations
create or replace view public.safe_published_questions as
select
  q.id as question_id,
  qv.id as question_version_id,
  q.question_type,
  qv.stem,
  qv.scenario_context,
  qv.difficulty,
  qv.exam_domain_tag,
  qv.is_original_practice
from public.questions q
join public.question_versions qv on qv.id = q.current_version_id
where q.status = 'published'
  and qv.status = 'published';

create or replace view public.safe_published_question_options as
select
  qo.id as option_id,
  qo.question_version_id,
  qo.option_key,
  qo.option_text,
  qo.sort_order
from public.question_options qo
join public.question_versions qv on qv.id = qo.question_version_id
join public.questions q on q.id = qv.question_id
where q.status = 'published'
  and qv.status = 'published'
  and q.current_version_id = qv.id;

grant select on public.safe_published_questions to anon, authenticated;
grant select on public.safe_published_question_options to anon, authenticated;

-- 8. Learner-owned data (strict auth.uid() scoping; cross-user access denied)
-- Practice session mutations and grading are server-only so learners cannot forge scores or status directly via PostgREST.
create policy "learners read own practice_sessions"
on public.practice_sessions for select to authenticated
using (user_id = (select auth.uid()));

create policy "learners read own practice_session_questions"
on public.practice_session_questions for select to authenticated
using (
  exists (
    select 1 from public.practice_sessions ps
    where ps.id = session_id and ps.user_id = (select auth.uid())
  )
);

create policy "learners read own practice_responses"
on public.practice_responses for select to authenticated
using (
  exists (
    select 1 from public.practice_sessions ps
    where ps.id = session_id and ps.user_id = (select auth.uid())
  )
);

create policy "learners read own practice_response_options"
on public.practice_response_options for select to authenticated
using (
  exists (
    select 1 from public.practice_responses pr
    join public.practice_sessions ps on ps.id = pr.session_id
    where pr.id = response_id and ps.user_id = (select auth.uid())
  )
);

create policy "learners manage own concept_progress"
on public.concept_progress for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "learners manage own topic_progress"
on public.topic_progress for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "learners manage own bookmarks"
on public.bookmarks for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- 9. Media assets, content reviews, and audit events
create policy "public read public media_assets"
on public.media_assets for select to anon, authenticated
using (
  visibility = 'public'
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors insert and update media_assets"
on public.media_assets for insert to authenticated
with check (public.is_editor_or_above((select auth.uid())));

create policy "editors update media_assets"
on public.media_assets for update to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

create policy "admins delete unused media_assets"
on public.media_assets for delete to authenticated
using (public.is_admin((select auth.uid())));

create policy "public read public content_asset_map"
on public.content_asset_map for select to anon, authenticated
using (
  exists (select 1 from public.media_assets ma where ma.id = asset_id and ma.visibility = 'public')
  or public.is_editor_or_above((select auth.uid()))
);

create policy "editors manage content_asset_map"
on public.content_asset_map for all to authenticated
using (public.is_editor_or_above((select auth.uid())))
with check (public.is_editor_or_above((select auth.uid())));

create policy "editors read content_reviews"
on public.content_reviews for select to authenticated
using (public.is_editor_or_above((select auth.uid())));

create policy "publishers insert content_reviews"
on public.content_reviews for insert to authenticated
with check (
  public.is_publisher_or_above((select auth.uid()))
  and reviewer_id = (select auth.uid())
);

create policy "admins and publishers read audit_events"
on public.audit_events for select to authenticated
using (public.is_publisher_or_above((select auth.uid())));

-- 10. Storage buckets and object policies (public-learning-assets vs private-source-material)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values
      (
        'public-learning-assets',
        'public-learning-assets',
        true,
        10485760,
        array['image/png', 'image/jpeg', 'image/webp']
      ),
      (
        'private-source-material',
        'private-source-material',
        false,
        20971520,
        array[
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
          'image/png',
          'image/jpeg',
          'image/webp'
        ]
      )
    on conflict (id) do nothing;
  end if;
end $$;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    execute 'drop policy if exists "public read approved learning assets" on storage.objects';
    execute 'create policy "public read approved learning assets" on storage.objects for select to anon, authenticated using (bucket_id = ''public-learning-assets'')';

    execute 'drop policy if exists "editors upload learning assets" on storage.objects';
    execute 'create policy "editors upload learning assets" on storage.objects for insert to authenticated with check (bucket_id in (''public-learning-assets'', ''private-source-material'') and public.is_editor_or_above((select auth.uid())))';

    execute 'drop policy if exists "editors read private source material" on storage.objects';
    execute 'create policy "editors read private source material" on storage.objects for select to authenticated using (bucket_id = ''private-source-material'' and public.is_editor_or_above((select auth.uid())))';

    execute 'drop policy if exists "admins delete storage assets" on storage.objects';
    execute 'create policy "admins delete storage assets" on storage.objects for delete to authenticated using (bucket_id in (''public-learning-assets'', ''private-source-material'') and public.is_admin((select auth.uid())))';
  end if;
end $$;
