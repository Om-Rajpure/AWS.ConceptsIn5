-- Migration: 001_foundation
-- Purpose: Extensions, shared updated_at trigger function, and idempotency storage.
-- Rollback / Forward-fix note: Drop api_idempotency_keys and set_updated_at() only on empty non-production DBs; prefer forward-fix migrations in production.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Stores idempotency keys for retryable mutations (session creation, submission, publishing)
create table if not exists public.api_idempotency_keys (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete cascade,
  operation text not null,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 128),
  request_hash text not null,
  response_status integer not null,
  response_body jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint api_idempotency_unique unique (actor_user_id, operation, idempotency_key)
);

create index if not exists idx_api_idempotency_expires_at
  on public.api_idempotency_keys (expires_at);
