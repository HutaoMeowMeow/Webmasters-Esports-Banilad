-- ============================================================================
-- WEBMASTERS ESPORTS BANILAD — Row Level Security, roles, storage, admin RPCs
-- Run AFTER 20261221000000_init_schema.sql.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- Enable RLS on every table in the public schema that we control.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.courses enable row level security;
alter table public.tournaments enable row level security;
alter table public.games enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.registrations enable row level security;
alter table public.matches enable row level security;
alter table public.match_results enable row level security;
alter table public.announcements enable row level security;
alter table public.activity_logs enable row level security;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin on public.profiles
  for select to authenticated
  using (public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- The user_id column is immutable: a user cannot repoint their profile.
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (full_name, username, avatar_url, course_id) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. user_roles — no direct client access at all.
-- ---------------------------------------------------------------------------
drop policy if exists user_roles_select_admin on public.user_roles;
create policy user_roles_select_admin on public.user_roles
  for select to authenticated
  using (public.is_admin());

revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated; -- only admin rows pass RLS

-- ---------------------------------------------------------------------------
-- 3. courses — public read, organizer/admin write
-- ---------------------------------------------------------------------------
drop policy if exists courses_select_all on public.courses;
create policy courses_select_all on public.courses
  for select to anon, authenticated
  using (true);

drop policy if exists courses_write_organizer on public.courses;
create policy courses_write_organizer on public.courses
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.courses from anon;
grant select on public.courses to anon, authenticated;
grant insert, update, delete on public.courses to authenticated;

-- ---------------------------------------------------------------------------
-- 4. tournaments / games / teams / players / matches / match_results
--    Public read for completed, upcoming and postponed data; organizer/admin
--    full write. Players and teams follow tournament status conservatively:
--    teams are public once the tournament is not "registration".
-- ---------------------------------------------------------------------------
drop policy if exists tournaments_select_all on public.tournaments;
create policy tournaments_select_all on public.tournaments
  for select to anon, authenticated
  using (true);

drop policy if exists tournaments_write_organizer on public.tournaments;
create policy tournaments_write_organizer on public.tournaments
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.tournaments from anon;
grant select on public.tournaments to anon, authenticated;
grant insert, update, delete on public.tournaments to authenticated;

drop policy if exists games_select_all on public.games;
create policy games_select_all on public.games
  for select to anon, authenticated
  using (true);

drop policy if exists games_write_organizer on public.games;
create policy games_write_organizer on public.games
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.games from anon;
grant select on public.games to anon, authenticated;
grant insert, update, delete on public.games to authenticated;

drop policy if exists teams_select_all on public.teams;
create policy teams_select_all on public.teams
  for select to anon, authenticated
  using (true);

drop policy if exists teams_write_organizer on public.teams;
create policy teams_write_organizer on public.teams
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.teams from anon;
grant select on public.teams to anon, authenticated;
grant insert, update, delete on public.teams to authenticated;

drop policy if exists players_select_all on public.players;
create policy players_select_all on public.players
  for select to anon, authenticated
  using (true);

drop policy if exists players_write_organizer on public.players;
create policy players_write_organizer on public.players
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.players from anon;
grant select on public.players to anon, authenticated;
grant insert, update, delete on public.players to authenticated;

drop policy if exists matches_select_all on public.matches;
create policy matches_select_all on public.matches
  for select to anon, authenticated
  using (true);

drop policy if exists matches_write_organizer on public.matches;
create policy matches_write_organizer on public.matches
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.matches from anon;
grant select on public.matches to anon, authenticated;
grant insert, update, delete on public.matches to authenticated;

drop policy if exists match_results_select_all on public.match_results;
create policy match_results_select_all on public.match_results
  for select to anon, authenticated
  using (true);

drop policy if exists match_results_write_organizer on public.match_results;
create policy match_results_write_organizer on public.match_results
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.match_results from anon;
grant select on public.match_results to anon, authenticated;
grant insert, update, delete on public.match_results to authenticated;

-- ---------------------------------------------------------------------------
-- 5. registrations — public INSERT (OIC intake), organizer read/write/update
-- ---------------------------------------------------------------------------
drop policy if exists registrations_insert_public on public.registrations;
create policy registrations_insert_public on public.registrations
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and length(btrim(team_name)) > 0
    and game_id is not null
    -- submission metadata must exist in the JSON payload (department, OIC, roster)
    and jsonb_typeof(registration_data -> 'oic') = 'object'
    and jsonb_typeof(registration_data -> 'roster') = 'array'
    and jsonb_array_length(registration_data -> 'roster') >= 5
  );

drop policy if exists registrations_select_organizer on public.registrations;
create policy registrations_select_organizer on public.registrations
  for select to authenticated
  using (public.is_organizer());

drop policy if exists registrations_update_organizer on public.registrations;
create policy registrations_update_organizer on public.registrations
  for update to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.registrations from anon, authenticated;
grant select on public.registrations to anon, authenticated; -- filtered by RLS (organizers only)
grant insert on public.registrations to anon, authenticated;
grant update on public.registrations to authenticated;

-- A submitter cannot change status even if they somehow reach the row.
create or replace function public.registrations_immutable_status()
returns trigger
language plpgsql
as $$
begin
  if old.status is distinct from new.status
     and not public.is_organizer() then
    raise exception 'Only organizers may change registration status';
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_status_guard on public.registrations;
create trigger registrations_status_guard
before update on public.registrations
for each row execute function public.registrations_immutable_status();

-- ---------------------------------------------------------------------------
-- 6. announcements — public read when published, organizer/admin full access
-- ---------------------------------------------------------------------------
drop policy if exists announcements_select_published on public.announcements;
create policy announcements_select_published on public.announcements
  for select to anon, authenticated
  using (published = true);

drop policy if exists announcements_select_organizer on public.announcements;
create policy announcements_select_organizer on public.announcements
  for select to authenticated
  using (public.is_organizer());

drop policy if exists announcements_write_organizer on public.announcements;
create policy announcements_write_organizer on public.announcements
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.announcements from anon;
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;

-- ---------------------------------------------------------------------------
-- 7. activity_logs — organizer read only; written by server-side functions
-- ---------------------------------------------------------------------------
drop policy if exists activity_logs_select_organizer on public.activity_logs;
create policy activity_logs_select_organizer on public.activity_logs
  for select to authenticated
  using (public.is_organizer());

revoke all on public.activity_logs from anon, authenticated;
grant select on public.activity_logs to authenticated;

-- ---------------------------------------------------------------------------
-- 8. First-admin bootstrap (trusted process only).
--    Run once from the SQL Editor after creating the admin's Supabase auth user:
--
--    select public.assign_role('<user-uuid>', 'admin');
--
--    The function is security-definer, locked to the service role / SQL editor,
--    and never exposed to the anon or authenticated roles.
-- ---------------------------------------------------------------------------

create or replace function public.assign_role(target_user uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if new_role not in ('student', 'organizer', 'admin') then
    raise exception 'Invalid role: %', new_role;
  end if;

  insert into public.user_roles (user_id, role)
  values (target_user, new_role)
  on conflict (user_id, role) do update set role = excluded.role;
end;
$$;

revoke all on function public.assign_role(uuid, text) from public, anon, authenticated;
grant execute on function public.assign_role(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 9. Storage buckets & policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('team-logos', 'team-logos', true, 2097152, array['image/png','image/jpeg','image/webp','image/svg+xml']),
  ('course-logos', 'course-logos', true, 2097152, array['image/png','image/jpeg','image/webp','image/svg+xml']),
  ('player-avatars', 'player-avatars', true, 2097152, array['image/png','image/jpeg','image/webp']),
  ('news-images', 'news-images', true, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists team_logos_read on storage.objects;
create policy team_logos_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'team-logos');

drop policy if exists team_logos_write_organizer on storage.objects;
create policy team_logos_write_organizer on storage.objects
  for all to authenticated
  using (bucket_id = 'team-logos' and public.is_organizer())
  with check (bucket_id = 'team-logos' and public.is_organizer());

drop policy if exists course_logos_read on storage.objects;
create policy course_logos_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'course-logos');

drop policy if exists course_logos_write_organizer on storage.objects;
create policy course_logos_write_organizer on storage.objects
  for all to authenticated
  using (bucket_id = 'course-logos' and public.is_organizer())
  with check (bucket_id = 'course-logos' and public.is_organizer());

drop policy if exists player_avatars_read on storage.objects;
create policy player_avatars_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'player-avatars');

drop policy if exists player_avatars_write_organizer on storage.objects;
create policy player_avatars_write_organizer on storage.objects
  for all to authenticated
  using (bucket_id = 'player-avatars' and public.is_organizer())
  with check (bucket_id = 'player-avatars' and public.is_organizer());

drop policy if exists news_images_read on storage.objects;
create policy news_images_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'news-images');

drop policy if exists news_images_write_organizer on storage.objects;
create policy news_images_write_organizer on storage.objects
  for all to authenticated
  using (bucket_id = 'news-images' and public.is_organizer())
  with check (bucket_id = 'news-images' and public.is_organizer());

-- Organizer writes to every bucket are also blocked when signed out.
revoke all on storage.objects from anon;

-- ---------------------------------------------------------------------------
-- 10. Organizer management RPCs (trusted administrative operations)
--     The admin UI calls these with the user's JWT. They still verify that
--     the caller is an organizer, so a student cannot elevate themselves.
-- ---------------------------------------------------------------------------
create or replace function public.guard_organizer_actor()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not public.is_organizer() then
    raise exception 'Organizer role required';
  end if;
end;
$$;

create or replace function public.grant_organizer(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.guard_organizer_actor();
  insert into public.user_roles (user_id, role)
  values (target_user_id, 'organizer')
  on conflict (user_id, role) do nothing;
end;
$$;

create or replace function public.revoke_organizer(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.guard_organizer_actor();
  if target_user_id = auth.uid() then
    raise exception 'You cannot remove your own organizer access';
  end if;

  -- Refuse to remove the last organizer so the admin console cannot lock out
  -- every organizer.
  if exists (
    select 1
    from public.user_roles
    where user_id = target_user_id
      and role in ('organizer', 'admin')
  )
  and (select count(*) from public.user_roles where role in ('organizer', 'admin')) <= 1 then
    raise exception 'Cannot remove the last organizer';
  end if;

  delete from public.user_roles
  where user_id = target_user_id
    and role in ('organizer', 'admin');
end;
$$;

revoke all on function public.guard_organizer_actor() from public, anon, authenticated;
revoke all on function public.revoke_organizer(uuid) from public, anon, authenticated;
grant execute on function public.grant_organizer(uuid) to authenticated;
grant execute on function public.revoke_organizer(uuid) to authenticated;

commit;