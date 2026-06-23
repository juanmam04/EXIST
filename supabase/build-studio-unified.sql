-- Build Studio unified schema (Supabase Auth + cloud files + server bridge)
-- Run in Supabase → SQL Editor after schema.sql
-- Idempotent — safe to run multiple times

-- ---------------------------------------------------------------------------
-- Builds: optional denormalized columns + backfill from data jsonb
-- ---------------------------------------------------------------------------

alter table public.builds
  add column if not exists execution_system jsonb,
  add column if not exists workspace jsonb;

update public.builds
set
  execution_system = coalesce(
    execution_system,
    data->'executionSystem',
    data->'execution_system'
  ),
  workspace = coalesce(
    workspace,
    data->'workspace',
    data->'workspace_legacy'
  )
where execution_system is null or workspace is null;

-- Keep data jsonb in sync for clients that only read `data`
update public.builds
set data = coalesce(data, '{}'::jsonb) || jsonb_build_object(
  'executionSystem', execution_system,
  'workspace', workspace
)
where execution_system is not null and workspace is not null;

-- ---------------------------------------------------------------------------
-- Cloud project files (uuid FK — matches schema.sql builds.id)
-- ---------------------------------------------------------------------------

drop table if exists public.build_file_snapshots cascade;
drop table if exists public.build_project_files cascade;

create table public.build_project_files (
  build_id uuid not null references public.builds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  path text not null,
  content text not null default '',
  language text,
  updated_at timestamptz not null default now(),
  primary key (build_id, path)
);

create index build_project_files_user_idx on public.build_project_files(user_id);
create index build_project_files_build_updated_idx on public.build_project_files(build_id, updated_at desc);

create table public.build_file_snapshots (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  version_id text,
  reason text not null,
  command text not null default '',
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index build_file_snapshots_build_idx on public.build_file_snapshots(build_id, created_at desc);

alter table public.build_project_files enable row level security;
alter table public.build_file_snapshots enable row level security;

drop policy if exists "Users manage own build files" on public.build_project_files;
create policy "Users manage own build files"
  on public.build_project_files for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own file snapshots" on public.build_file_snapshots;
create policy "Users manage own file snapshots"
  on public.build_file_snapshots for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
