-- Build Studio project files (cloud storage)
-- Run in Supabase → SQL Editor after schema.sql
-- Compatible with builds.id / builds.user_id as text (server-side schema)

create table if not exists public.build_project_files (
  build_id text not null references public.builds(id) on delete cascade,
  user_id text not null,
  path text not null,
  content text not null default '',
  language text,
  updated_at timestamptz not null default now(),
  primary key (build_id, path)
);

create index if not exists build_project_files_user_idx on public.build_project_files(user_id);

create table if not exists public.build_file_snapshots (
  id uuid primary key default gen_random_uuid(),
  build_id text not null references public.builds(id) on delete cascade,
  user_id text not null,
  version_id text,
  reason text not null,
  command text not null default '',
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists build_file_snapshots_build_idx on public.build_file_snapshots(build_id, created_at desc);

alter table public.build_project_files enable row level security;
alter table public.build_file_snapshots enable row level security;

drop policy if exists "Users manage own build files" on public.build_project_files;
create policy "Users manage own build files"
  on public.build_project_files for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

drop policy if exists "Users manage own file snapshots" on public.build_file_snapshots;
create policy "Users manage own file snapshots"
  on public.build_file_snapshots for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);
