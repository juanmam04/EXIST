-- Share Progress — progress_updates table
-- Run in Supabase → SQL Editor after schema.sql
-- Or: npm run db:progress-updates

create table if not exists public.progress_updates (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  raw_input text not null,
  tone text not null,
  voice text,
  outputs jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists progress_updates_build_id_idx
  on public.progress_updates(build_id, created_at desc);

create index if not exists progress_updates_user_id_idx
  on public.progress_updates(user_id);

alter table public.progress_updates enable row level security;

drop policy if exists "Users can view own progress updates" on public.progress_updates;
create policy "Users can view own progress updates"
  on public.progress_updates for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own progress updates" on public.progress_updates;
create policy "Users can insert own progress updates"
  on public.progress_updates for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.builds b
      where b.id = build_id and b.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own progress updates" on public.progress_updates;
create policy "Users can update own progress updates"
  on public.progress_updates for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own progress updates" on public.progress_updates;
create policy "Users can delete own progress updates"
  on public.progress_updates for delete
  using (auth.uid() = user_id);
