-- Roforge Studio native Selection state: only the authenticated bridge can write.
create table public.studio_selection_snapshots (
  session_id uuid primary key references public.studio_sessions(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  revision uuid not null,
  objects jsonb not null default '[]'::jsonb check(jsonb_typeof(objects)='array' and octet_length(objects::text)<20000),
  truncated boolean not null default false,
  updated_at timestamptz not null default now()
);
create index studio_selection_owner on public.studio_selection_snapshots(owner_id,updated_at desc);
alter table public.studio_selection_snapshots enable row level security;
revoke all on public.studio_selection_snapshots from anon,authenticated;
alter table public.studio_commands drop constraint if exists studio_commands_kind_check;
alter table public.studio_commands add constraint studio_commands_kind_check
  check(kind in ('build','patch','insert_asset','select','edit_selection'));
