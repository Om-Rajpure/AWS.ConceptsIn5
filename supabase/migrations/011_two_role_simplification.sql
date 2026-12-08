-- Migration: 011_two_role_simplification
-- Purpose: Simplify platform authorization from 4 roles ('learner', 'editor', 'publisher', 'admin')
--          to strictly 2 roles ('user', 'admin'), add profile account_status + platform_settings,
--          and update triggers, SQL functions, and RLS policies safely without privilege escalation.
-- Review Notice: Existing 'learner', 'editor', and 'publisher' role rows migrate to 'user';
--                existing 'admin' rows remain 'admin'. Promote designated staff manually via SQL if needed.

-- 1. Extend profiles with admin-managed account_status (active | suspended)
alter table public.profiles
  add column if not exists account_status text not null default 'active'
  check (account_status in ('active', 'suspended'));

-- 2. Add platform_settings table for Admin Studio configuration with strict RLS
create table if not exists public.platform_settings (
  key text primary key check (key ~ '^[a-z0-9_]+$'),
  value jsonb not null default '{}'::jsonb,
  description text null,
  updated_by uuid null references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger trg_platform_settings_updated_at
before update on public.platform_settings
for each row execute function public.set_updated_at();

alter table public.platform_settings enable row level security;

insert into public.platform_settings (key, value, description)
values
  ('public_signup_enabled', 'true'::jsonb, 'Allow new user registration via Supabase Auth sign-up'),
  ('practice_immediate_feedback_enabled', 'true'::jsonb, 'Allow immediate question feedback mode in Practice Arena'),
  ('require_lab_cleanup_verification', 'true'::jsonb, 'Require critical cleanup checklist verification before marking labs complete'),
  ('editorial_policy_notice', '"All AWS learning assets and lab guides must follow official AWS docs; embedded YouTube screenshots are strictly prohibited."'::jsonb, 'Editorial compliance notice')
on conflict (key) do nothing;

-- 3. Safely migrate existing user_roles rows BEFORE tightening CHECK constraint
--    Security-first rule: NEVER promote ordinary users or legacy editorial roles to admin automatically.
--    Only explicit existing 'admin' rows keep 'admin'; 'learner', 'editor', and 'publisher' map cleanly to 'user'.
insert into public.user_roles (user_id, role, assigned_by, created_at, expires_at)
select ur.user_id, 'user', ur.assigned_by, ur.created_at, ur.expires_at
from public.user_roles ur
where ur.role in ('learner', 'editor', 'publisher')
on conflict (user_id, role) do nothing;

delete from public.user_roles
where role in ('learner', 'editor', 'publisher');

-- Ensure every existing user profile has at least baseline 'user' (or 'admin') role
insert into public.user_roles (user_id, role)
select p.id, 'user'
from public.profiles p
where not exists (
  select 1 from public.user_roles ur where ur.user_id = p.id
)
on conflict (user_id, role) do nothing;

-- Replace legacy 4-role CHECK constraint with strict ('user', 'admin') constraint
alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles
  add constraint user_roles_role_check check (role in ('user', 'admin'));

-- 4. Update new-user signup trigger to assign baseline 'user' role (not 'learner')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.profiles (id, display_name, account_status)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), ''),
    'active'
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

-- 5. Align SQL role helper functions strictly to two-role authorization ('admin' only for privileged actions)
create or replace function public.is_admin(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_any_role(target_user_id, array['admin']);
$$;

-- Legacy helper signatures retained solely for policy compatibility; strictly enforce admin-only access
create or replace function public.is_editor_or_above(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_admin(target_user_id);
$$;

create or replace function public.is_publisher_or_above(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_admin(target_user_id);
$$;

-- 6. Strengthen RLS policies for Admin management (profiles account_status, deletes, labs, settings, audit)
create policy "admins update any user profile status"
on public.profiles for update to authenticated
using (public.is_admin((select auth.uid())))
with check (public.is_admin((select auth.uid())));

-- Keep normal users from altering their own account_status
create or replace function public.guard_profile_account_status()
returns trigger
language plpgsql
as $$
begin
  if new.account_status is distinct from old.account_status then
    if current_setting('role', true) <> 'service_role'
       and not public.is_admin((select auth.uid())) then
      raise exception 'FORBIDDEN: Only administrators may modify account_status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_account_status on public.profiles;
create trigger trg_guard_profile_account_status
before update on public.profiles
for each row execute function public.guard_profile_account_status();

create policy "admins read platform_settings"
on public.platform_settings for select to authenticated
using (public.is_admin((select auth.uid())));

create policy "admins manage platform_settings"
on public.platform_settings for all to authenticated
using (public.is_admin((select auth.uid())))
with check (public.is_admin((select auth.uid())));

create policy "admins insert audit_events"
on public.audit_events for insert to authenticated
with check (public.is_admin((select auth.uid())));
