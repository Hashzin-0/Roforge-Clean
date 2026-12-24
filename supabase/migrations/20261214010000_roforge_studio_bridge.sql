-- Roforge Studio: pareamento efêmero, sessões revogáveis e fila persistente separada do editor web.
create table public.studio_pair_codes (
  code_hash text primary key check (code_hash ~ '^[a-f0-9]{64}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
create index studio_pair_codes_expiry on public.studio_pair_codes(expires_at);
create table public.studio_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  studio_name text not null check (char_length(studio_name) between 1 and 80),
  enabled boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index studio_sessions_owner_recent on public.studio_sessions(owner_id,last_seen_at desc);
create table public.studio_commands (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.studio_sessions(id) on delete cascade,
  request_id uuid not null,
  kind text not null check(kind in ('build','patch')),
  payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=1500000),
  status text not null default 'queued' check(status in ('queued','running','completed','failed','cancelled')),
  result_json jsonb check(result_json is null or octet_length(result_json::text)<=10000),
  error_message text check(error_message is null or char_length(error_message)<=500),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(owner_id,request_id)
);
create index studio_commands_queue on public.studio_commands(session_id,status,created_at);
-- Evitar expor códigos, tokens e execução do plugin diretamente a usuários anônimos.
alter table public.studio_pair_codes enable row level security;
alter table public.studio_sessions enable row level security;
alter table public.studio_commands enable row level security;
create policy studio_sessions_owner_read on public.studio_sessions for select to authenticated using(owner_id=(select auth.uid()));
create policy studio_sessions_owner_revoke on public.studio_sessions for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy studio_commands_owner_read on public.studio_commands for select to authenticated using(owner_id=(select auth.uid()));
revoke all on public.studio_pair_codes, public.studio_sessions, public.studio_commands from anon,authenticated;
grant select,update on public.studio_sessions to authenticated;
grant select on public.studio_commands to authenticated;
-- As escritas e o pareamento são feitos exclusivamente por uma rota server-side validada.
