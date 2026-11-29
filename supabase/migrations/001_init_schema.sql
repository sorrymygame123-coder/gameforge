-- ============================================================================
-- GameForge Database Schema & Row-Level Security (RLS)
-- ============================================================================

-- 1. PROFILES TABLE
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  avatar_url text,
  xp bigint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'player_' || substr(new.id::text, 1, 8))
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. GAMES TABLE
create table public.games (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique not null,
  title text not null,
  description text,
  dimension text not null check (dimension in ('2d', '3d')),
  engine text not null check (engine in ('threejs', 'phaser', 'godot', 'custom')),
  bundle_url text not null,
  thumbnail_url text,
  max_valid_score bigint not null default 1000000,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_games_published on public.games(is_published, created_at desc);
alter table public.games enable row level security;

create policy "Published games are viewable by everyone"
  on public.games for select using (is_published = true or auth.uid() = creator_id);

create policy "Creators can insert their own games"
  on public.games for insert with check (auth.uid() = creator_id);

create policy "Creators can update their own games"
  on public.games for update using (auth.uid() = creator_id);

-- 3. CLOUD GAME SAVES TABLE
create table public.game_saves (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  save_blob jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

alter table public.game_saves enable row level security;

create policy "Users can view their own saves"
  on public.game_saves for select using (auth.uid() = user_id);

create policy "Users can upsert their own saves"
  on public.game_saves for insert with check (auth.uid() = user_id);

create policy "Users can update their own saves"
  on public.game_saves for update using (auth.uid() = user_id);

-- 4. LEADERBOARDS TABLE
create table public.leaderboards (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  score bigint not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_leaderboards_game_score on public.leaderboards(game_id, score desc);
alter table public.leaderboards enable row level security;

create policy "Leaderboards are viewable by everyone"
  on public.leaderboards for select using (true);

-- Note: No direct INSERT policy for clients! Scores are inserted via Edge Function using service_role.
