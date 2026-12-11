-- FS-port-addons database setup.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.

-- ---------- Tables ----------
create table if not exists public.mods (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  title         text not null check (char_length(title) between 1 and 100),
  description   text not null check (char_length(description) <= 5000),
  author        text,
  photo_url     text,
  modsfire_url  text,
  source_link   text,
  file_path     text,
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_by  uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Row Level Security ----------
alter table public.mods   enable row level security;
alter table public.admins enable row level security;

drop policy if exists "anyone reads approved mods" on public.mods;
create policy "anyone reads approved mods" on public.mods
  for select using (status = 'approved');

drop policy if exists "owners read their own submissions" on public.mods;
create policy "owners read their own submissions" on public.mods
  for select to authenticated using (submitted_by = auth.uid());

drop policy if exists "signed-in users submit pending mods" on public.mods;
create policy "signed-in users submit pending mods" on public.mods
  for insert to authenticated
  with check (submitted_by = auth.uid() and status = 'pending' and modsfire_url is null);

drop policy if exists "admin full access to mods" on public.mods;
create policy "admin full access to mods" on public.mods
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "users read own admin row" on public.admins;
create policy "users read own admin row" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ---------- Storage ----------
-- photos: public (shown on the site). submissions: private (only you can download).
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('photos', 'photos', true, 8388608),
  ('submissions', 'submissions', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "users upload own photos" on storage.objects;
create policy "users upload own photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users upload own submissions" on storage.objects;
create policy "users upload own submissions" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "admin manages all files" on storage.objects;
create policy "admin manages all files" on storage.objects
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Make yourself the admin ----------
-- 1. Sign up on your site first, then
-- 2. replace the email below with yours and run this line on its own:
--
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
