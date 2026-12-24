create table public.privacy_rights_requests(
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete set null,
 kind text not null check(kind in ('access','correction','portability','opposition','erasure','review','other')),
 message text not null check(char_length(btrim(message)) between 10 and 4000),
 status text not null default 'pending' check(status in ('pending','processing','fulfilled','rejected')),
 reply text check(reply is null or length(reply)<=3000),
 created_at timestamptz not null default now(),
 resolved_at timestamptz
);
create index privacy_rights_requests_open on public.privacy_rights_requests(status,created_at desc);
alter table public.privacy_rights_requests enable row level security;
revoke all on public.privacy_rights_requests from anon,authenticated;
create policy privacy_own_requests on public.privacy_rights_requests for select to authenticated using(user_id=(select auth.uid()));
grant select on public.privacy_rights_requests to authenticated;
-- Public terms acceptance is recorded separately from optional analytics consent.
