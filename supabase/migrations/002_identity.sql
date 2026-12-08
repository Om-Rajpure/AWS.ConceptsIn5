-- Migration: 002_identity
-- Purpose: User profiles, protected role assignments (learner, editor, publisher, admin), and non-recursive role helper functions.
-- Forward-fix note: avatar_asset_id FK to media_assets is added in 008_assets_editorial.sql after media_assets exists.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(trim(display_name)) <= 120),
  avatar_asset_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('learner', 'editor', 'publisher', 'admin')),
  assigned_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz null,
  constraint user_roles_user_role_unique unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles (user_id);
create index if not exists idx_user_roles_role on public.user_roles (role);

-- Safe, non-recursive role lookup helpers for RLS and trusted SQL functions.
create or replace function public.has_any_role(target_user_id uuid, required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = target_user_id
      and ur.role = any(required_roles)
      and (ur.expires_at is null or ur.expires_at > now())
  );
$$;

create or replace function public.has_role(target_user_id uuid, required_role text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_any_role(target_user_id, array[required_role]);
$$;

create or replace function public.is_editor_or_above(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_any_role(target_user_id, array['editor', 'publisher', 'admin']);
$$;

create or replace function public.is_publisher_or_above(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_any_role(target_user_id, array['publisher', 'admin']);
$$;

create or replace function public.is_admin(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_role(target_user_id, 'admin');
$$;

revoke all on function public.has_any_role(uuid, text[]) from public;
revoke all on function public.has_role(uuid, text) from public;
revoke all on function public.is_editor_or_above(uuid) from public;
revoke all on function public.is_publisher_or_above(uuid) from public;
revoke all on function public.is_admin(uuid) from public;

grant execute on function public.has_any_role(uuid, text[]) to authenticated, service_role;
grant execute on function public.has_role(uuid, text) to authenticated, service_role;
grant execute on function public.is_editor_or_above(uuid) to authenticated, service_role;
grant execute on function public.is_publisher_or_above(uuid) to authenticated, service_role;
grant execute on function public.is_admin(uuid) to authenticated, service_role;

-- Provision profile and baseline 'learner' role on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'learner')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
