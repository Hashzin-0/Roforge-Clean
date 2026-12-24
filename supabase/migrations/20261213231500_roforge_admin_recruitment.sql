-- Roforge team governance, recruitment, announcements, and audit.
-- The two founding owners are bound only to confirmed Supabase Auth identities.
create schema if not exists roforge_private;
revoke all on schema roforge_private from PUBLIC, anon, authenticated;

create table public.team_members(
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','admin','moderator','reviewer')),
 assigned_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index team_members_role on public.team_members(role);
create table public.team_announcements(
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(title) between 5 and 120),
 body text not null check(length(body) between 10 and 900),
 href text not null default '/',
 active boolean not null default true,
 priority integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null,
 check(length(href) between 1 and 500)
);
create index team_announcements_public on public.team_announcements(active,priority desc,created_at desc);

create table public.team_recruitment_openings(
 role text primary key check(role in ('admin','moderator','reviewer')),
 is_open boolean not null default false,
 description text not null default '',
 updated_by uuid references auth.users(id) on delete set null,
 updated_at timestamptz not null default now(),
 check(length(description)<=1000)
);
insert into public.team_recruitment_openings(role,is_open) values
 ('admin',false),('moderator',false),('reviewer',false);

create table public.team_recruitment_applications(
 id uuid primary key default gen_random_uuid(),
 role text not null references public.team_recruitment_openings(role),
 user_id uuid not null references auth.users(id) on delete cascade,
 motivation text not null check(length(motivation) between 30 and 2500),
 status text not null default 'pending' check(status in ('pending','accepted','rejected','revoked')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 unique(user_id,role)
);
create index team_recruitment_applications_status on public.team_recruitment_applications(status,role,created_at desc);

create table public.team_audit_logs(
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null check(length(action) between 2 and 100),
 target_id uuid,
 detail jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index team_audit_logs_recent on public.team_audit_logs(created_at desc);
alter table public.community_reviews add column if not exists gemini_triage jsonb;

do $$ declare tbl text; begin
 foreach tbl in array array['team_members','team_announcements','team_recruitment_openings','team_recruitment_applications','team_audit_logs']
 loop
  execute format('alter table public.%I enable row level security',tbl);
  execute format('revoke all on table public.%I from anon, authenticated',tbl);
  execute format('grant select, insert, update, delete on table public.%I to service_role',tbl);
 end loop;
end $$;
grant usage, select on sequence public.team_audit_logs_id_seq to service_role;

-- Trigger functions are placed in a schema inaccessible to browser roles.
create or replace function roforge_private.sync_team_claim() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid; new_role text;
begin
 uid:=coalesce(new.user_id,old.user_id);
 new_role:=case when TG_OP='DELETE' then null else new.role end;
 update auth.users set raw_app_meta_data=
  case when new_role is null
   then coalesce(raw_app_meta_data,'{}'::jsonb)-'roforge_role'
   else jsonb_set(coalesce(raw_app_meta_data,'{}'::jsonb),'{roforge_role}',
    to_jsonb(case when new_role in ('owner','admin') then 'admin' else new_role end),true)
  end
 where id=uid;
 return coalesce(new,old);
end $$;
create trigger sync_roforge_team_claim after insert or update of role or delete
 on public.team_members for each row execute function roforge_private.sync_team_claim();

create or replace function roforge_private.seed_verified_owners() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if new.email_confirmed_at is not null
 and lower(new.email) in ('aymatsu00@gmail.com','hashiramanakamoto0@gmail.com')
 then
   insert into public.team_members(user_id,role)
   values(new.id,'owner')
   on conflict(user_id) do update set role='owner',updated_at=now();
 end if;
 return new;
end $$;
create trigger roforge_owner_registration
 after insert or update of email_confirmed_at on auth.users
 for each row execute function roforge_private.seed_verified_owners();
insert into public.team_members(user_id,role)
select id,'owner' from auth.users
where email_confirmed_at is not null
 and lower(email) in ('aymatsu00@gmail.com','hashiramanakamoto0@gmail.com')
on conflict(user_id) do update set role='owner',updated_at=now();

revoke all on function roforge_private.sync_team_claim() from PUBLIC, anon, authenticated;
revoke all on function roforge_private.seed_verified_owners() from PUBLIC, anon, authenticated;

insert into public.team_announcements(title,body,href,active,priority)
values ('Roforge: novas funcionalidades','O catálogo comunitário, o editor Roblox e as ferramentas de avaliação estão evoluindo. Acompanhe as novidades na plataforma.','/catalogo/comunidade',true,10);
