-- Studio migration template (copied into generated projects as supabase/migrations/001_*.sql)
-- Replace TABLE_NAME with your entity table.

create table if not exists public.TABLE_NAME (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

alter table public.TABLE_NAME enable row level security;

create policy "Users read own TABLE_NAME"
  on public.TABLE_NAME for select using (auth.uid() = user_id);

create policy "Users insert own TABLE_NAME"
  on public.TABLE_NAME for insert with check (auth.uid() = user_id);

create policy "Users update own TABLE_NAME"
  on public.TABLE_NAME for update using (auth.uid() = user_id);

create policy "Users delete own TABLE_NAME"
  on public.TABLE_NAME for delete using (auth.uid() = user_id);
