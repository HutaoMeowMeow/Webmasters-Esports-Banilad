-- ============================================================================
-- WEBMASTERS ESPORTS BANILAD — official sponsors table, RLS and storage bucket
-- Run AFTER 20261221000100_rls_storage.sql.
-- Safe to re-run: objects are created only when missing and policies are
-- dropped/recreated inside a transaction. No existing data is modified.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. sponsors — official WEBMASTERS ESPORTS sponsors shown on the public site
-- ---------------------------------------------------------------------------
create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  logo_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sponsors_name_required check (length(btrim(name)) > 0)
);

create index if not exists sponsors_active_idx on public.sponsors (is_active, created_at desc);
create index if not exists sponsors_name_idx on public.sponsors (lower(name));
create index if not exists sponsors_logo_path_idx on public.sponsors (logo_path);

-- Keep updated_at current using the shared helper from the init migration.
drop trigger if exists sponsors_touch on public.sponsors;
create trigger sponsors_touch
before update on public.sponsors
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Row Level Security — public reads active rows only; organizers manage all
-- ---------------------------------------------------------------------------
alter table public.sponsors enable row level security;

drop policy if exists sponsors_select_active on public.sponsors;
create policy sponsors_select_active on public.sponsors
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists sponsors_select_organizer on public.sponsors;
create policy sponsors_select_organizer on public.sponsors
  for select to authenticated
  using (public.is_organizer());

drop policy if exists sponsors_write_organizer on public.sponsors;
create policy sponsors_write_organizer on public.sponsors
  for all to authenticated
  using (public.is_organizer())
  with check (public.is_organizer());

revoke insert, update, delete on public.sponsors from anon;
grant select on public.sponsors to anon, authenticated;
grant insert, update, delete on public.sponsors to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Storage bucket & policies — public logo reads, organizer-only writes
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('sponsor-logos', 'sponsor-logos', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists sponsor_logos_read on storage.objects;
create policy sponsor_logos_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'sponsor-logos');

drop policy if exists sponsor_logos_write_organizer on storage.objects;
create policy sponsor_logos_write_organizer on storage.objects
  for all to authenticated
  using (bucket_id = 'sponsor-logos' and public.is_organizer())
  with check (bucket_id = 'sponsor-logos' and public.is_organizer());

-- Public visitors never write to Storage objects.
revoke all on storage.objects from anon;

commit;
