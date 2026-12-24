-- Community contributions, public author profiles and evidence-backed review workflow.
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists bio text not null default '' check (char_length(bio) <= 1600);
alter table public.profiles add column if not exists banner_url text check (banner_url is null or char_length(banner_url) <= 2048);
alter table public.profiles add column if not exists links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array' and octet_length(links::text) <= 4096);
update public.profiles set username = 'u-' || left(replace(id::text, '-', ''),29) where username is null;
create unique index if not exists community_profiles_username_unique on public.profiles (lower(username));
alter table public.profiles add constraint community_profiles_username_check
 check (username is null or username ~ '^[a-z0-9][a-z0-9-]{2,31}$');

create or replace function private.community_default_username()
returns trigger language plpgsql set search_path = '' as $$
begin
 if new.username is null then new.username := 'u-' || left(replace(new.id::text, '-', ''),29); end if;
 return new;
end $$;
drop trigger if exists community_profile_username on public.profiles;
create trigger community_profile_username before insert on public.profiles
for each row execute function private.community_default_username();

drop policy if exists profiles_read_own on public.profiles;
drop policy if exists community_profiles_public on public.profiles;
create policy community_profiles_public on public.profiles for select to anon, authenticated using (true);
grant select on public.profiles to anon;

create table if not exists public.community_submissions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('skill','agent','mcp','api','diretriz','vault','asset','template','script')),
 slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
 title text not null check (char_length(title) between 3 and 120),
 description text not null check (char_length(description) between 10 and 4000),
 version text not null default '1.0.0' check (char_length(version) between 1 and 40),
 category text not null default 'Geral' check (char_length(category) between 1 and 80),
 license text not null default 'unspecified' check (char_length(license) between 1 and 100),
 source_url text check (source_url is null or char_length(source_url) <= 2048),
 tags text[] not null default '{}',
 status text not null default 'quarantine' check(status in ('quarantine','review','approved','blocked','removed')),
 audit_status text not null default 'pending',
 audit_summary jsonb not null default '{}'::jsonb check(octet_length(audit_summary::text) <= 131072),
 file_manifest jsonb not null default '[]'::jsonb check(octet_length(file_manifest::text) <= 65536),
 content_sha256 text not null check(content_sha256 ~ '^[a-f0-9]{64}$'),
 roforge_verified boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 published_at timestamptz,
 unique(kind,slug)
);
create index if not exists community_submissions_owner_idx on public.community_submissions(owner_id,created_at desc);
create index if not exists community_submissions_public_idx on public.community_submissions(kind,status,published_at desc);
create index if not exists community_submissions_sha_idx on public.community_submissions(owner_id,content_sha256);
create trigger community_submissions_updated before update on public.community_submissions
for each row execute function private.touch_updated_at();

create table if not exists public.community_reactions (
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('star','hype')),
 created_at timestamptz not null default now(),
 primary key(submission_id,user_id,kind)
);
create index if not exists community_reactions_popular_idx on public.community_reactions(submission_id,kind);

create table if not exists public.community_comments (
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 2 and 3000),
 created_at timestamptz not null default now()
);
create index if not exists community_comments_recent on public.community_comments(submission_id,created_at desc);

create table if not exists public.community_reviews (
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 rating text not null check(rating in ('excellent','good','regular','bad','terrible')),
 score integer not null check(score in (0,25,50,80,100)),
 task_description text not null check(char_length(task_description) between 10 and 2000),
 commentary text not null check(char_length(commentary) between 10 and 4000),
 before_path text not null,
 after_path text not null,
 status text not null default 'pending' check(status in ('pending','verified','rejected')),
 version text not null,
 created_at timestamptz not null default now(),
 unique(submission_id,user_id,version)
);
create index if not exists community_reviews_public on public.community_reviews(submission_id,status);

create table if not exists public.community_reports (
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reason text not null check(char_length(reason) between 10 and 2000),
 created_at timestamptz not null default now(),
 unique(submission_id,user_id)
);

do $$ declare item text; begin
 foreach item in array array['community_submissions','community_reactions','community_comments','community_reviews','community_reports'] loop
  execute format('alter table public.%I enable row level security',item);
  execute format('revoke all on public.%I from anon, authenticated',item);
  execute format('grant select on public.%I to anon, authenticated',item);
 end loop;
end $$;
create policy community_submissions_visible on public.community_submissions for select to anon,authenticated
 using(status='approved' or (select auth.uid())=owner_id);
create policy community_reactions_visible on public.community_reactions for select to anon,authenticated
 using(exists(select 1 from public.community_submissions e where e.id=submission_id and e.status='approved'));
create policy community_comments_visible on public.community_comments for select to anon,authenticated
 using(exists(select 1 from public.community_submissions e where e.id=submission_id and e.status='approved'));
create policy community_reviews_visible on public.community_reviews for select to anon,authenticated
 using(status='verified' and exists(select 1 from public.community_submissions e where e.id=submission_id and e.status='approved')
 or (select auth.uid())=user_id);
-- No client INSERT/UPDATE/DELETE grant. Authenticated REST server validates identity, audits and uses server-only key.
create or replace view public.community_metrics with (security_invoker=true) as
select e.id as submission_id,
 (select count(*) from public.community_reactions r where r.submission_id=e.id and r.kind='star')::int as stars,
 (select count(*) from public.community_reactions r where r.submission_id=e.id and r.kind='hype')::int as hypes,
 (select count(*) from public.community_reviews v where v.submission_id=e.id and v.status='verified')::int as review_count,
 coalesce((select round(avg(v.score)) from public.community_reviews v where v.submission_id=e.id and v.status='verified'),0)::int as efficacy
from public.community_submissions e where e.status='approved';
grant select on public.community_metrics to anon, authenticated;
insert into storage.buckets(id,name,public,file_size_limit)
values('roforge-community-private','roforge-community-private',false,16000000)
on conflict (id) do nothing;
-- This bucket has deliberately no authenticated client upload/read policy.
-- Only the audited server uploads and generates short-lived URLs for eligible content.
