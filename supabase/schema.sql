-- EXIST Supabase schema (Auth + profiles + builds)
-- Run in Supabase → SQL Editor

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  plan text not null default 'free',
  role text not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Builds (full payload in data jsonb)
-- ---------------------------------------------------------------------------

create table if not exists public.builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  original_idea text not null,
  mode text not null default 'idea',
  build_readiness integer not null default 0,
  launch_readiness integer not null default 0,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists builds_user_id_idx on public.builds(user_id);

alter table public.builds enable row level security;

drop policy if exists "Users can view own builds" on public.builds;
create policy "Users can view own builds"
  on public.builds for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own builds" on public.builds;
create policy "Users can insert own builds"
  on public.builds for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own builds" on public.builds;
create policy "Users can update own builds"
  on public.builds for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own builds" on public.builds;
create policy "Users can delete own builds"
  on public.builds for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Build sessions (normalized — optional sync from app later)
-- ---------------------------------------------------------------------------

create table if not exists public.build_sessions (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  goal text,
  status text not null default 'not_started',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists build_sessions_build_id_idx on public.build_sessions(build_id);

alter table public.build_sessions enable row level security;

drop policy if exists "Users can view own build sessions" on public.build_sessions;
create policy "Users can view own build sessions"
  on public.build_sessions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own build sessions" on public.build_sessions;
create policy "Users can insert own build sessions"
  on public.build_sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own build sessions" on public.build_sessions;
create policy "Users can update own build sessions"
  on public.build_sessions for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own build sessions" on public.build_sessions;
create policy "Users can delete own build sessions"
  on public.build_sessions for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Decisions
-- ---------------------------------------------------------------------------

create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  decision text not null,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.decisions enable row level security;

drop policy if exists "Users can manage own decisions" on public.decisions;
create policy "Users can manage own decisions"
  on public.decisions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Feedback
-- ---------------------------------------------------------------------------

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  build_id uuid references public.builds(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  type text not null default 'feedback',
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

drop policy if exists "Users can manage own feedback" on public.feedback;
create policy "Users can manage own feedback"
  on public.feedback for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Waitlist
-- ---------------------------------------------------------------------------

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  email text,
  plan_interested text not null,
  source text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

drop policy if exists "Users can insert waitlist" on public.waitlist;
create policy "Users can insert waitlist"
  on public.waitlist for insert
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Users can view own waitlist" on public.waitlist;
create policy "Users can view own waitlist"
  on public.waitlist for select
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Share Progress — progress_updates
-- ---------------------------------------------------------------------------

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
