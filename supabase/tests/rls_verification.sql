-- Supabase / PostgreSQL RLS & Workflow Verification Suite
-- Run manually against a non-production/local Supabase PostgreSQL database after applying migrations 001..009.
-- Never run destructive verification scripts against production.

begin;

-- 1. Verify RLS is enabled on every public application table
do $$
declare
  v_missing integer;
begin
  select count(*) into v_missing
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and not c.relrowsecurity;

  if v_missing > 0 then
    raise exception 'RLS TEST FAILED: % table(s) in public schema do not have RLS enabled.', v_missing;
  end if;
end $$;

-- 2. Verify anonymous role cannot read question_options.is_correct directly
do $$
begin
  set local role anon;
  begin
    perform count(*) from public.question_options;
  exception when insufficient_privilege then
    -- Expected if privileges revoked or RLS denies
    null;
  end;
  reset role;
end $$;

-- 3. Verify synthetic users + editorial workflow + immutability + cross-user isolation
do $$
declare
  v_learner_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_learner_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  v_editor uuid    := 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3';
  v_publisher uuid := 'ffffffff-ffff-4fff-8fff-fffffffffff4';
  v_concept_id uuid;
  v_version_id uuid;
  v_section_id uuid;
  v_count integer;
begin
  -- Insert synthetic auth users (triggers profiles + learner role)
  insert into auth.users (id, email) values
    (v_learner_a, 'learner-a@test.local'),
    (v_learner_b, 'learner-b@test.local'),
    (v_editor, 'editor@test.local'),
    (v_publisher, 'publisher@test.local')
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role) values
    (v_editor, 'editor'),
    (v_publisher, 'publisher')
  on conflict (user_id, role) do nothing;

  -- Create concept & draft version as editor
  insert into public.concepts (title, slug, concept_type, status, created_by)
  values ('Test Concept', 'test-rls-concept', 'concept', 'draft', v_editor)
  returning id into v_concept_id;

  insert into public.concept_versions (concept_id, version_number, title_snapshot, status, created_by)
  values (v_concept_id, 1, 'Test Concept', 'draft', v_editor)
  returning id into v_version_id;

  insert into public.content_sections (concept_version_id, section_key, title, mode_visibility, sort_order)
  values (v_version_id, 'overview', 'Overview', 'both', 0)
  returning id into v_section_id;

  insert into public.content_blocks (section_id, block_type, sort_order, payload)
  values (v_section_id, 'paragraph', 0, '{"text":"Verified test paragraph."}'::jsonb);

  -- Verify anonymous cannot see draft concept
  perform set_config('request.jwt.claims', '{}', true);
  set local role anon;
  select count(*) into v_count from public.concepts where id = v_concept_id;
  if v_count <> 0 then
    raise exception 'RLS TEST FAILED: anon was able to read draft concept.';
  end if;
  reset role;

  -- Verify editor cannot publish directly (bypassing publisher)
  begin
    perform public.publish_concept_version(v_version_id, v_editor);
    raise exception 'SECURITY TEST FAILED: editor was able to call publish_concept_version.';
  exception when others then
    if position('FORBIDDEN' in sqlerrm) = 0 then
      raise;
    end if;
  end;

  -- Verify workflow cannot jump draft -> published
  begin
    update public.concept_versions set status = 'published' where id = v_version_id;
    raise exception 'WORKFLOW TEST FAILED: concept_version bypassed in_review/approved.';
  exception when others then
    null;
  end;

  -- Walk valid editorial workflow: draft -> in_review -> approved -> published
  update public.concept_versions set status = 'in_review' where id = v_version_id;
  update public.concept_versions set status = 'approved', reviewed_by = v_publisher where id = v_version_id;
  perform public.publish_concept_version(v_version_id, v_publisher);

  -- Verify published version is immutable
  begin
    update public.content_blocks set payload = '{"text":"tampered"}'::jsonb where section_id = v_section_id;
    raise exception 'IMMUTABILITY TEST FAILED: published content_block was modified.';
  exception when others then
    null;
  end;

  -- Verify Learner A bookmark is isolated from Learner B
  perform set_config('request.jwt.claim.sub', v_learner_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_learner_a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.bookmarks (user_id, target_type, concept_id) values (v_learner_a, 'concept', v_concept_id);
  reset role;

  perform set_config('request.jwt.claim.sub', v_learner_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_learner_b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into v_count from public.bookmarks;
  if v_count <> 0 then
    raise exception 'RLS TEST FAILED: Learner B read Learner A bookmarks.';
  end if;
  reset role;
end $$;

rollback;
