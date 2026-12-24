alter table public.discord_link_codes add column delegated_token text, add column token_expires_at timestamptz;
alter table public.discord_accounts add column delegated_token text, add column token_expires_at timestamptz;
create table public.discord_tool_requests (
  digest text primary key,
  discord_id text not null references public.discord_accounts(discord_id) on delete cascade,
  tool_name text not null,
  arguments jsonb not null,
  expires_at timestamptz not null
);
alter table public.discord_tool_requests enable row level security;
revoke all on public.discord_tool_requests from anon, authenticated;
grant all on public.discord_tool_requests to service_role;

create index discord_tool_requests_expiry on public.discord_tool_requests(expires_at);
