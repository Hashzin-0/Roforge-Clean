create table if not exists public.catalog_interactions (
  id uuid primary key default gen_random_uuid(),
  resource_key text not null check (char_length(resource_key) between 12 and 180),
  author_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('comment','request','discussion','feedback')),
  body text not null check (char_length(btrim(body)) between 2 and 3000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists catalog_interactions_resource_status_created_idx
  on public.catalog_interactions (resource_key, status, created_at desc);
alter table public.catalog_interactions enable row level security;
revoke all on public.catalog_interactions from anon, authenticated;
grant all on public.catalog_interactions to service_role;
