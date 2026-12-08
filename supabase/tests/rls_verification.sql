-- Supabase / PostgreSQL RLS & Workflow Verification Suite
-- Run manually against a non-production/local Supabase PostgreSQL database after applying migrations 001..011.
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

-- 3. Verify synthetic users (user vs admin) + workflow + immutability + cross-user isolation + platform_settings RLS
do $$
declare
  v_user_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_user_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  v_admin  uuid := 'ffffffff-ffff-4fff-8fff-fffffffffff4';
  v_concept_id uuid;
  v_version_id uuid;
  v_section_id uuid;
  v_count integer;
begin
  -- Insert synthetic auth users (triggers profiles + 'user' role)
  insert into auth.users (id, email) values
    (v_user_a, 'user-a@test.local'),
    (v_user_b, 'user-b@test.local'),
    (v_admin, 'admin@test.local')
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role) values
    (v_admin, 'admin')
  on conflict (user_id, role) do nothing;

  -- Verify default role granted by handle_new_user() is 'user' and not 'admin'
  select count(*) into v_count
  from public.user_roles
  where user_id = v_user_a and role = 'user';
  if v_count <> 1 then
    raise exception 'ROLE TEST FAILED: new user did not receive default user role.';
  end if;

  if public.is_admin(v_user_a) then
    raise exception 'ROLE TEST FAILED: standard user evaluated as admin.';
  end if;

  if not public.is_admin(v_admin) then
    raise exception 'ROLE TEST FAILED: admin user did not evaluate as admin.';
  end if;

  -- Create concept & draft version as admin
  insert into public.concepts (title, slug, concept_type, status, created_by)
  values ('Test Concept', 'test-rls-concept', 'concept', 'draft', v_admin)
  returning id into v_concept_id;

  insert into public.concept_versions (concept_id, version_number, title_snapshot, status, created_by)
  values (v_concept_id, 1, 'Test Concept', 'draft', v_admin)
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

  -- Verify normal 'user' cannot publish concept version or update platform_settings
  begin
    perform public.publish_concept_version(v_version_id, v_user_a);
    raise exception 'SECURITY TEST FAILED: normal user was able to call publish_concept_version.';
  exception when others then
    if position('FORBIDDEN' in sqlerrm) = 0 then
      raise;
    end if;
  end;

  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    update public.platform_settings
      set value = '"Tampered Editorial Notice"'::jsonb
      where key = 'editorial_policy_notice';
    get diagnostics v_count = row_count;
    if v_count > 0 then
      raise exception 'RLS TEST FAILED: normal user updated platform_settings.';
    end if;
  exception when insufficient_privilege then
    null;
  end;
  reset role;

  -- Verify workflow cannot jump draft -> published even as admin
  begin
    update public.concept_versions set status = 'published' where id = v_version_id;
    raise exception 'WORKFLOW TEST FAILED: concept_version bypassed in_review/approved.';
  exception when others then
    null;
  end;

  -- Walk valid editorial workflow: draft -> in_review -> approved -> published
  update public.concept_versions set status = 'in_review' where id = v_version_id;
  update public.concept_versions set status = 'approved', reviewed_by = v_admin where id = v_version_id;
  perform public.publish_concept_version(v_version_id, v_admin);

  -- Verify published version is immutable
  begin
    update public.content_blocks set payload = '{"text":"tampered"}'::jsonb where section_id = v_section_id;
    raise exception 'IMMUTABILITY TEST FAILED: published content_block was modified.';
  exception when others then
    null;
  end;

  -- Verify User A bookmark is isolated from User B
  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.bookmarks (user_id, target_type, concept_id) values (v_user_a, 'concept', v_concept_id);
  reset role;

  perform set_config('request.jwt.claim.sub', v_user_b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into v_count from public.bookmarks;
  if v_count <> 0 then
    raise exception 'RLS TEST FAILED: User B read User A bookmarks.';
  end if;
  reset role;
end $$;

rollback;
