-- Institutional author profiles preserve catalog attribution while Roforge staff moderate them.
create table public.institutional_author_profiles (
 slug text primary key check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
 display_name text not null check (length(display_name) between 1 and 120),
 bio text not null default '' check (length(bio) <= 1600),
 avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
 banner_url text check (banner_url is null or banner_url ~ '^https://'),
 links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 8),
 owner_user_id uuid references auth.users(id) on delete set null,
 author_user_id uuid references auth.users(id) on delete set null,
 manager_user_id uuid references auth.users(id) on delete set null,
 assigned_admin_id uuid references auth.users(id) on delete set null,
 assigned_admin_can_transfer boolean not null default false,
 created_by uuid references auth.users(id) on delete set null,
 updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.institutional_author_profiles enable row level security;
revoke all on table public.institutional_author_profiles from anon, authenticated;
grant select, insert, update, delete on table public.institutional_author_profiles to service_role;

-- Keep roadmap launch records compatible with the universal ResourceKey catalog.
alter table public.resource_launches drop constraint if exists resource_launches_resource_key_check;
alter table public.resource_launches add constraint resource_launches_resource_key_check
 check (resource_key ~ '^(catalog:(skill|agent|mcp|api|asset|vault|diretriz|jailbreak|engine):[a-z0-9]+(-[a-z0-9]+)*|community:[0-9a-f-]{36})$');
create table public.institutional_author_profile_audit (
 id bigint generated always as identity primary key,
 slug text not null,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null check (length(action) between 2 and 60),
 target_user_id uuid references auth.users(id) on delete set null,
 detail jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index institutional_author_profile_audit_recent on public.institutional_author_profile_audit(slug,created_at desc);
alter table public.institutional_author_profile_audit enable row level security;
revoke all on table public.institutional_author_profile_audit from anon, authenticated;
grant select, insert on table public.institutional_author_profile_audit to service_role;
grant usage, select on sequence public.institutional_author_profile_audit_id_seq to service_role;

do $$ declare roforge_owner uuid; begin
 select tm.user_id into roforge_owner
 from public.team_members tm join auth.users u on u.id=tm.user_id
 where tm.role='owner' and lower(u.email)='aymatsu00@gmail.com' and u.email_confirmed_at is not null
 limit 1;
 if roforge_owner is null then
  raise exception 'Confirmed Supabase owner aymatsu00@gmail.com was not found; institutional author profiles were not assigned.';
 end if;
 insert into public.institutional_author_profiles as existing_profile
  (slug,display_name,owner_user_id,manager_user_id,created_by,updated_by)
 values
  ('roforge','Roforge',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('kim','Kim',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('lihfolk','LihFolk',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('luks','Luks',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('markruiz00','MarkRuiz00',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('npcmotion','NPCMotion',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('roblox','Roblox',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('vanta-studios','Vanta Studios',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('vik','Vik',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('zou-et-al','Zou et al.',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('anthropic','Anthropic',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('greshake-et-al','Greshake et al.',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('jiang-et-al','Jiang et al.',roforge_owner,roforge_owner,roforge_owner,roforge_owner),
  ('russinovich-salem-e-eldan','Russinovich, Salem e Eldan',roforge_owner,roforge_owner,roforge_owner,roforge_owner)
 on conflict(slug) do update set
  owner_user_id=coalesce(existing_profile.owner_user_id,excluded.owner_user_id),
  manager_user_id=coalesce(existing_profile.manager_user_id,excluded.manager_user_id),
  updated_at=now();
 insert into public.institutional_author_profile_audit(slug,actor_id,action,target_user_id,detail)
 select slug,roforge_owner,'temporary_owner_assignment',roforge_owner,'{"assigned_to":"confirmed_owner"}'::jsonb
 from public.institutional_author_profiles;
end $$;

create or replace function public.transfer_institutional_author_profile(
 p_slug text, p_actor uuid, p_email text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
 actor_role text;
 current_profile public.institutional_author_profiles%rowtype;
 target_id uuid;
begin
 select role into actor_role from public.team_members where user_id = p_actor;
 select * into current_profile from public.institutional_author_profiles where slug = p_slug for update;
 if not found then raise exception 'PROFILE_NOT_FOUND'; end if;
 if p_slug = 'roforge' then raise exception 'OWNER_ONLY_PROFILE_CANNOT_TRANSFER'; end if;
 if coalesce(actor_role,'')='owner' then
  null;
 elsif actor_role='admin' then
  if current_profile.assigned_admin_id is distinct from p_actor or current_profile.assigned_admin_can_transfer is not true
  then raise exception 'PROFILE_TRANSFER_FORBIDDEN'; end if;
 else
  raise exception 'PROFILE_TRANSFER_FORBIDDEN';
 end if;
 select id into target_id from auth.users
  where lower(email) = lower(trim(p_email)) and email_confirmed_at is not null and last_sign_in_at is not null
  limit 1;
 if target_id is null then return null; end if;
 if target_id = current_profile.author_user_id then return target_id; end if;
 if current_profile.author_user_id is null and target_id = current_profile.owner_user_id then return null; end if;
 update public.institutional_author_profiles
  set owner_user_id = target_id, author_user_id = target_id, manager_user_id = target_id, updated_by = p_actor, updated_at = now()
  where slug = p_slug;
 insert into public.institutional_author_profile_audit(slug,actor_id,action,target_user_id,detail)
  values(p_slug,p_actor,'account_transferred',target_id,'{"email_verified":true,"has_authenticated":true}'::jsonb);
 return target_id;
end $$;
revoke all on function public.transfer_institutional_author_profile(text,uuid,text) from public, anon, authenticated;
grant execute on function public.transfer_institutional_author_profile(text,uuid,text) to service_role;
