-- Share Progress — progress_updates table
-- Supports schema.sql (uuid) and reset.sql / legacy (text id)
-- Run: npm run db:progress-updates

do $$
declare
  builds_id_type text;
begin
  select c.data_type into builds_id_type
  from information_schema.columns c
  where c.table_schema = 'public' and c.table_name = 'builds' and c.column_name = 'id';

  if builds_id_type is null then
    raise exception 'public.builds table not found — run schema.sql or reset.sql first';
  end if;

  if builds_id_type = 'uuid' then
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
  else
    create table if not exists public.progress_updates (
      id uuid primary key default gen_random_uuid(),
      build_id text not null references public.builds(id) on delete cascade,
      user_id text not null,
      raw_input text not null,
      tone text not null,
      voice text,
      outputs jsonb not null,
      created_at timestamptz not null default now()
    );

    alter table public.progress_updates enable row level security;

    drop policy if exists "Users can view own progress updates" on public.progress_updates;
    create policy "Users can view own progress updates"
      on public.progress_updates for select
      using (auth.uid()::text = user_id);

    drop policy if exists "Users can insert own progress updates" on public.progress_updates;
    create policy "Users can insert own progress updates"
      on public.progress_updates for insert
      with check (
        auth.uid()::text = user_id
        and exists (
          select 1 from public.builds b
          where b.id = build_id and b.user_id = auth.uid()::text
        )
      );

    drop policy if exists "Users can update own progress updates" on public.progress_updates;
    create policy "Users can update own progress updates"
      on public.progress_updates for update
      using (auth.uid()::text = user_id)
      with check (auth.uid()::text = user_id);

    drop policy if exists "Users can delete own progress updates" on public.progress_updates;
    create policy "Users can delete own progress updates"
      on public.progress_updates for delete
      using (auth.uid()::text = user_id);
  end if;
end $$;

create index if not exists progress_updates_build_id_idx
  on public.progress_updates(build_id, created_at desc);

create index if not exists progress_updates_user_id_idx
  on public.progress_updates(user_id);
