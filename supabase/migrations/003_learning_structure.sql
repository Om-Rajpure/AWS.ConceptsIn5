-- Migration: 003_learning_structure
-- Purpose: Certification paths, domains, topics, concept identities, and topic-to-concept mappings.

create table if not exists public.certification_paths (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text null,
  certification_code text null check (certification_code is null or char_length(trim(certification_code)) <= 32),
  level text null check (level is null or level in ('beginner', 'intermediate', 'advanced')),
  status text not null default 'draft' check (status in ('draft', 'published', 'retired')),
  sort_order integer not null default 0 check (sort_order >= 0),
  published_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_certification_paths_status_sort
  on public.certification_paths (status, sort_order);

create trigger trg_certification_paths_updated_at
before update on public.certification_paths
for each row execute function public.set_updated_at();

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.certification_paths(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 2 and 160),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text null,
  sort_order integer not null default 0 check (sort_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint domains_path_slug_unique unique (path_id, slug),
  constraint domains_path_sort_unique unique (path_id, sort_order)
);

create index if not exists idx_domains_path_sort
  on public.domains (path_id, sort_order);

create trigger trg_domains_updated_at
before update on public.domains
for each row execute function public.set_updated_at();

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 2 and 160),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text null,
  learning_objectives jsonb null check (learning_objectives is null or jsonb_typeof(learning_objectives) = 'array'),
  sort_order integer not null default 0 check (sort_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topics_domain_slug_unique unique (domain_id, slug),
  constraint topics_domain_sort_unique unique (domain_id, sort_order)
);

create index if not exists idx_topics_domain_sort
  on public.topics (domain_id, sort_order);

create trigger trg_topics_updated_at
before update on public.topics
for each row execute function public.set_updated_at();

create table if not exists public.concepts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 180),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  concept_type text not null check (concept_type in ('service', 'concept', 'feature', 'comparison', 'glossary')),
  short_description text null,
  category text null check (category is null or char_length(trim(category)) <= 64),
  difficulty text null check (difficulty is null or difficulty in ('beginner', 'intermediate', 'advanced')),
  status text not null default 'draft' check (status in ('draft', 'published', 'retired')),
  current_version_id uuid null,
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_concepts_status_category
  on public.concepts (status, category);

create trigger trg_concepts_updated_at
before update on public.concepts
for each row execute function public.set_updated_at();

create table if not exists public.topic_concepts (
  topic_id uuid not null references public.topics(id) on delete cascade,
  concept_id uuid not null references public.concepts(id) on delete restrict,
  sort_order integer not null default 0 check (sort_order >= 0),
  is_required boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (topic_id, concept_id)
);

create index if not exists idx_topic_concepts_concept_id
  on public.topic_concepts (concept_id);
create index if not exists idx_topic_concepts_topic_sort
  on public.topic_concepts (topic_id, sort_order);
