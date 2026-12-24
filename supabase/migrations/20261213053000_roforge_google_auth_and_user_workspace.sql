-- Roforge: Google OAuth user profiles and isolated cloud workspaces.
-- Google provider credentials and allowed redirect URLs are configured in Supabase Auth, never in SQL.
create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Usuário' check (char_length(display_name) between 1 and 100),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ui_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  document_json jsonb not null check (
    jsonb_typeof(document_json) = 'object'
    and document_json ->> 'schemaVersion' = '1.0'
    and octet_length(document_json::text) <= 16000000
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ui_projects_owner_recent
  on public.ui_projects (owner_id, updated_at desc);

create table if not exists public.user_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('skill', 'agent', 'mcp', 'api', 'asset', 'diretriz', 'vault')),
  slug text not null check (char_length(slug) between 1 and 160),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, slug)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 32768),
  updated_at timestamptz not null default now()
);

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), 'Usuário'), 100),
    nullif(left(coalesce(new.raw_user_meta_data ->> 'avatar_url', ''), 2048), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.touch_updated_at() from public, anon, authenticated;
revoke all on function private.create_profile_for_new_user() from public, anon, authenticated;

drop trigger if exists roforge_profile_created on auth.users;
create trigger roforge_profile_created
after insert on auth.users for each row
execute function private.create_profile_for_new_user();

drop trigger if exists roforge_profiles_updated on public.profiles;
create trigger roforge_profiles_updated before update on public.profiles
for each row execute function private.touch_updated_at();

drop trigger if exists roforge_projects_updated on public.ui_projects;
create trigger roforge_projects_updated before update on public.ui_projects
for each row execute function private.touch_updated_at();

drop trigger if exists roforge_preferences_updated on public.user_preferences;
create trigger roforge_preferences_updated before update on public.user_preferences
for each row execute function private.touch_updated_at();

-- Existing authenticated accounts can already have identities before the migration.
insert into public.profiles (id, display_name, avatar_url)
select
  id,
  left(coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), nullif(raw_user_meta_data ->> 'name', ''), 'Usuário'), 100),
  nullif(left(coalesce(raw_user_meta_data ->> 'avatar_url', ''), 2048), '')
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.ui_projects enable row level security;
alter table public.user_favorites enable row level security;
alter table public.user_preferences enable row level security;

create policy profiles_read_own on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy profiles_edit_own on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy ui_projects_read_own on public.ui_projects
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy ui_projects_create_own on public.ui_projects
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy ui_projects_edit_own on public.ui_projects
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy ui_projects_delete_own on public.ui_projects
  for delete to authenticated using ((select auth.uid()) = owner_id);

create policy user_favorites_read_own on public.user_favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_favorites_create_own on public.user_favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy user_favorites_delete_own on public.user_favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy user_preferences_read_own on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_preferences_create_own on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy user_preferences_edit_own on public.user_preferences
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.profiles, public.ui_projects, public.user_favorites, public.user_preferences from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.ui_projects to authenticated;
grant select, insert, delete on public.user_favorites to authenticated;
grant select, insert, update on public.user_preferences to authenticated;
