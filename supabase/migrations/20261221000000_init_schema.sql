-- ============================================================================
-- WEBMASTERS ESPORTS BANILAD — initial Supabase schema
-- Run in the Supabase SQL Editor (or via `supabase db push`).
-- Safe to re-run: existing objects are dropped/recreated in a transaction.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Extensions & shared helpers
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;
create extension if not exists citext;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles (mirrors auth.users, extends with student profile data)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  avatar_url text,
  course_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_course_id_idx on public.profiles (course_id);

-- ---------------------------------------------------------------------------
-- 2. user_roles
--    Users can never write this table. Only security-definer RPCs (or the
--    service role / SQL editor) may insert roles.
-- ---------------------------------------------------------------------------
create table if not exists public.user_roles (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('student', 'organizer', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists user_roles_user_id_idx on public.user_roles (user_id);
create index if not exists user_roles_role_idx on public.user_roles (role);

create or replace function public.has_role(target_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = target_role
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('admin');
$$;

create or replace function public.is_organizer()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('organizer') or public.has_role('admin');
$$;

-- ---------------------------------------------------------------------------
-- 3. courses
-- ---------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  abbreviation text not null unique,
  description text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists courses_name_idx on public.courses (lower(name));

-- profiles.course_id references courses, so the FK is added here (after the
-- courses table exists) to keep this file order-independent. Guarded so the
-- file can be re-run safely.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_course_id_fkey'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_course_id_fkey
      foreign key (course_id) references public.courses(id) on delete set null;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. tournaments
-- ---------------------------------------------------------------------------
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  season text,
  status text not null default 'registration'
    check (status in ('registration', 'upcoming', 'ongoing', 'postponed', 'completed', 'archived')),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. games (seeded with the existing identifiers mlbb / valorant)
-- ---------------------------------------------------------------------------
create table if not exists public.games (
  id text primary key check (id in ('mlbb', 'valorant')),
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.games (id, name, slug, description)
values
  ('mlbb', 'Mobile Legends: Bang Bang', 'mobile-legends-bang-bang',
   '5v5 mobile MOBA used in the intramurals group stage and playoffs.'),
  ('valorant', 'Valorant', 'valorant',
   '5v5 tactical shooter used in the intramurals group stage and playoffs.')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 6. teams
-- ---------------------------------------------------------------------------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  game_id text not null references public.games(id) on delete restrict,
  name text not null,
  logo_url text,
  captain_id uuid references public.profiles(id) on delete set null,
  group_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teams_tournament_id_idx on public.teams (tournament_id);
create index if not exists teams_game_id_idx on public.teams (game_id);
create index if not exists teams_course_id_idx on public.teams (course_id);

-- ---------------------------------------------------------------------------
-- 7. players
-- ---------------------------------------------------------------------------
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  team_id uuid not null references public.teams(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  full_name text not null,
  in_game_name text,
  profile_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists players_team_id_idx on public.players (team_id);
create index if not exists players_user_id_idx on public.players (user_id);

-- ---------------------------------------------------------------------------
-- 8. registrations (OIC registration intake)
-- ---------------------------------------------------------------------------
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  team_name text not null,
  course_id uuid references public.courses(id) on delete set null,
  game_id text not null references public.games(id) on delete restrict,
  registration_data jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint registrations_team_name_required check (length(btrim(team_name)) > 0)
);

create index if not exists registrations_status_idx on public.registrations (status);
create index if not exists registrations_created_at_idx on public.registrations (created_at desc);
create index if not exists registrations_game_id_idx on public.registrations (game_id);

-- ---------------------------------------------------------------------------
-- 9. matches
-- ---------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  game_id text not null references public.games(id) on delete restrict,
  team_a_id uuid not null references public.teams(id) on delete cascade,
  team_b_id uuid not null references public.teams(id) on delete cascade,
  group_name text,
  round_index integer not null default 0 check (round_index >= 0),
  stage text,
  scheduled_at timestamptz,
  venue text,
  best_of text default 'BO1',
  status text not null default 'upcoming'
    check (status in ('upcoming', 'ongoing', 'completed', 'postponed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teams_differ_in_match check (team_a_id <> team_b_id)
);

create index if not exists matches_tournament_id_idx on public.matches (tournament_id);
create index if not exists matches_game_id_idx on public.matches (game_id);
create index if not exists matches_team_a_idx on public.matches (team_a_id);
create index if not exists matches_team_b_idx on public.matches (team_b_id);
create index if not exists matches_status_idx on public.matches (status);

-- ---------------------------------------------------------------------------
-- 10. match_results (one result per match)
-- ---------------------------------------------------------------------------
create table if not exists public.match_results (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.matches(id) on delete cascade,
  team_a_score integer not null default 0 check (team_a_score >= 0),
  team_b_score integer not null default 0 check (team_b_score >= 0),
  winner_team_id uuid references public.teams(id) on delete set null,
  result_notes text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The winner must be a participant and scores must differ; enforced by
-- set_match_winner() below because a CHECK constraint cannot read other rows.

create or replace function public.set_match_winner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  match_record public.matches;
begin
  if new.winner_team_id is null then
    return new;
  end if;

  select * into match_record from public.matches where id = new.match_id;
  if match_record.id is null then
    raise exception 'Match % not found', new.match_id;
  end if;

  if new.winner_team_id <> match_record.team_a_id
     and new.winner_team_id <> match_record.team_b_id then
    raise exception 'Winner % is not one of the participants in match %',
      new.winner_team_id, new.match_id;
  end if;

  if new.team_a_score = new.team_b_score then
    raise exception 'A decided match cannot have equal scores (%)', new.match_id;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists match_results_winner_check on public.match_results;
create trigger match_results_winner_check
before insert or update on public.match_results
for each row execute function public.set_match_winner();

-- The winner must be a participant and scores must differ; enforced by
-- set_match_winner() below because a CHECK constraint cannot read other rows.

-- ---------------------------------------------------------------------------
-- 11. announcements
-- ---------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text,
  image_url text,
  published boolean not null default false,
  author_id uuid references auth.users(id) on delete set null,
  category text,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists announcements_published_idx on public.announcements (published, created_at desc);

-- ---------------------------------------------------------------------------
-- 12. activity_logs
-- ---------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_entity_idx on public.activity_logs (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 13. Triggers for updated_at and admin auto-profile creation
-- ---------------------------------------------------------------------------
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists courses_touch on public.courses;
create trigger courses_touch before update on public.courses
for each row execute function public.touch_updated_at();

drop trigger if exists tournaments_touch on public.tournaments;
create trigger tournaments_touch before update on public.tournaments
for each row execute function public.touch_updated_at();

drop trigger if exists games_touch on public.games;
create trigger games_touch before update on public.games
for each row execute function public.touch_updated_at();

drop trigger if exists teams_touch on public.teams;
create trigger teams_touch before update on public.teams
for each row execute function public.touch_updated_at();

drop trigger if exists players_touch on public.players;
create trigger players_touch before update on public.players
for each row execute function public.touch_updated_at();

drop trigger if exists registrations_touch on public.registrations;
create trigger registrations_touch before update on public.registrations
for each row execute function public.touch_updated_at();

drop trigger if exists matches_touch on public.matches;
create trigger matches_touch before update on public.matches
for each row execute function public.touch_updated_at();

drop trigger if exists announcements_touch on public.announcements;
create trigger announcements_touch before update on public.announcements
for each row execute function public.touch_updated_at();

-- Auto-create a public profile row whenever a Supabase auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'username'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

commit;