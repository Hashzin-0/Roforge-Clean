create table public.catalog_author_profiles (
 author text primary key,
 bio text not null default '' check (length(bio)<=1000),
 manager_id uuid references public.profiles(id) on delete set null,
 verified_by uuid references auth.users(id) on delete set null,
 verification_note text,
 check (manager_id is null or (author <> 'Roforge' and length(verification_note)>=12 and verification_note is not null))
);
alter table public.catalog_author_profiles enable row level security;
revoke all on public.catalog_author_profiles from anon, authenticated;
grant select,insert,update on public.catalog_author_profiles to service_role;
create table public.catalog_interactions (
 id uuid primary key default gen_random_uuid(),
 resource_key text not null check (resource_key like 'catalog:%'),
 author_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check (kind in ('comment','request','discussion','feedback')),
 body text not null check (length(body) between 2 and 3000),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index catalog_interactions_lookup on public.catalog_interactions(resource_key,status,created_at desc);
alter table public.catalog_interactions enable row level security;
revoke all on public.catalog_interactions from anon, authenticated;
grant select,insert,update on public.catalog_interactions to service_role;
