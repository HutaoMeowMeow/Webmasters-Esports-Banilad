-- ============================================================================
-- WEBMASTERS ESPORTS BANILAD — Security Hardening Phase 2
-- REVIEW ONLY. Do not run against production without approval.
--
-- Purpose:
--   1. Let authenticated users read only their own roles safely.
--   2. Replace browser-side auth.users access with guarded RPCs.
--   3. Block organizers from changing administrator access.
--   4. Close the unused anonymous registration insert path.
--   5. Remove SVG from public logo upload buckets.
--   6. Reduce public SELECT exposure of internal auth user IDs.
--
-- This migration contains no DELETE or data rewrite statements. Existing
-- uploaded files are not deleted. It is safe to re-run: functions are
-- replaced, policies are dropped/recreated, and grants/revokes are idempotent.
--
-- Deployment note: apply this migration together with the Phase 2 application
-- changes. The previously deployed frontend selects columns removed below and
-- still uses the old browser queries, so do not apply this migration alone.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Own-role lookup for authenticated users
--    Security definer so the user does not need direct SELECT on user_roles.
-- ---------------------------------------------------------------------------
create or replace function public.get_my_roles()
returns table (role text)
language sql
stable
security definer
set search_path = public
as $$
  select ur.role
  from public.user_roles ur
  where ur.user_id = auth.uid();
$$;

revoke all on function public.get_my_roles() from public, anon;
grant execute on function public.get_my_roles() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Account directory RPC (replaces the invalid browser auth.users query)
--    - Only authenticated organizers/admins can call it.
--    - Returns only user ID, email, last sign-in, and assigned roles.
--    - Organizers do not receive administrator accounts.
--    - Administrators receive all accounts.
-- ---------------------------------------------------------------------------
create or replace function public.list_account_directory()
returns table (
  user_id uuid,
  email text,
  last_sign_in_at timestamptz,
  roles text[]
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  caller_is_admin boolean;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_organizer() then
    raise exception 'Organizer role required';
  end if;

  caller_is_admin := public.is_admin();

  return query
    select
      u.id as user_id,
      u.email::text as email,
      u.last_sign_in_at,
      coalesce(
        array_agg(distinct ur.role order by ur.role) filter (where ur.role is not null),
        '{}'::text[]
      ) as roles
    from auth.users u
    left join public.user_roles ur on ur.user_id = u.id
    where u.email is not null
      and (
        caller_is_admin
        or not exists (
          select 1
          from public.user_roles admin_role
          where admin_role.user_id = u.id
            and admin_role.role = 'admin'
        )
      )
    group by u.id, u.email, u.last_sign_in_at
    order by u.last_sign_in_at desc nulls last, u.email asc;
end;
$$;

revoke all on function public.list_account_directory() from public, anon;
grant execute on function public.list_account_directory() to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Role management: preserve organizer management, protect admin roles
-- ---------------------------------------------------------------------------
create or replace function public.grant_organizer(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Serialize role changes with revoke_organizer so concurrent transactions
  -- cannot both pass the role-safety checks.
  perform pg_advisory_xact_lock(hashtext('webmasters.role_management')::bigint);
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
declare
  target_is_admin boolean;
  caller_is_admin boolean;
begin
  -- Serialize role changes with grant_organizer so two concurrent revokes
  -- cannot both pass the last-administrator or last-organizer checks.
  perform pg_advisory_xact_lock(hashtext('webmasters.role_management')::bigint);
  perform public.guard_organizer_actor();

  if target_user_id = auth.uid() then
    raise exception 'You cannot remove your own organizer access';
  end if;

  caller_is_admin := public.is_admin();
  target_is_admin := exists (
    select 1
    from public.user_roles
    where user_id = target_user_id
      and role = 'admin'
  );

  -- Only administrators may change administrator privileges.
  if target_is_admin and not caller_is_admin then
    raise exception 'Only administrators may change administrator access';
  end if;

  -- Never remove the last administrator account.
  if target_is_admin
     and (select count(distinct user_id)
          from public.user_roles
          where role = 'admin') <= 1 then
    raise exception 'Cannot remove the last administrator';
  end if;

  -- Never remove the last remaining organizer/admin account.
  if exists (
    select 1
    from public.user_roles
    where user_id = target_user_id
      and role in ('organizer', 'admin')
  )
  and (select count(distinct user_id)
       from public.user_roles
       where role in ('organizer', 'admin')) <= 1 then
    raise exception 'Cannot remove the last organizer';
  end if;

  delete from public.user_roles
  where user_id = target_user_id
    and role in ('organizer', 'admin');
end;
$$;

-- Privileged RPCs: remove implicit PUBLIC/anon execution and allow only
-- authenticated callers. The functions still verify organizer/admin roles.
revoke all on function public.guard_organizer_actor() from public, anon, authenticated;
revoke all on function public.grant_organizer(uuid) from public, anon;
grant execute on function public.grant_organizer(uuid) to authenticated, service_role;
revoke all on function public.revoke_organizer(uuid) from public, anon;
grant execute on function public.revoke_organizer(uuid) to authenticated, service_role;

-- Role helper functions used by RLS policies: no anonymous RPC exposure.
revoke all on function public.has_role(text) from public, anon;
grant execute on function public.has_role(text) to authenticated, service_role;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
revoke all on function public.is_organizer() from public, anon;
grant execute on function public.is_organizer() to authenticated, service_role;

-- Keep the trusted bootstrap function private to service_role / SQL editor.
revoke all on function public.assign_role(uuid, text) from public, anon, authenticated;
grant execute on function public.assign_role(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Registration intake: the current application has no public registration
--    form. Remove anonymous INSERT and allow authenticated organizers only.
--    If a public form is restored later, add a separate hardened policy with
--    strict field limits, pending status, null reviewer fields, and rate
--    limiting/CAPTCHA outside RLS.
-- ---------------------------------------------------------------------------
drop policy if exists registrations_insert_public on public.registrations;
drop policy if exists registrations_insert_organizer on public.registrations;
create policy registrations_insert_organizer on public.registrations
  for insert to authenticated
  with check (public.is_organizer());

revoke insert on public.registrations from anon;
grant insert on public.registrations to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Storage: remove SVG from public logo buckets. Existing files remain.
-- ---------------------------------------------------------------------------
update storage.buckets
set allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']::text[]
where id in ('team-logos', 'course-logos');

-- ---------------------------------------------------------------------------
-- 6. Reduce public SELECT exposure of internal auth user IDs.
--    Base table INSERT/UPDATE/DELETE privileges for organizers remain intact.
-- ---------------------------------------------------------------------------
revoke select on public.players from anon, authenticated;
grant select (
  id,
  team_id,
  course_id,
  full_name,
  in_game_name,
  profile_image_url,
  created_at,
  updated_at
) on public.players to anon, authenticated;

revoke select on public.teams from anon, authenticated;
grant select (
  id,
  tournament_id,
  course_id,
  game_id,
  name,
  logo_url,
  group_name,
  created_at,
  updated_at
) on public.teams to anon, authenticated;

revoke select on public.match_results from anon, authenticated;
grant select (
  id,
  match_id,
  team_a_score,
  team_b_score,
  winner_team_id,
  result_notes,
  created_at,
  updated_at
) on public.match_results to anon, authenticated;

revoke select on public.announcements from anon, authenticated;
grant select (
  id,
  title,
  slug,
  excerpt,
  content,
  image_url,
  published,
  category,
  featured,
  created_at,
  updated_at
) on public.announcements to anon, authenticated;

-- Ask PostgREST/Supabase to refresh its schema cache after this migration.
notify pgrst, 'reload schema';

commit;
