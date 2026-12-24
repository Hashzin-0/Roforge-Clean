-- Short-lived invitations. Only the server may read or modify these rows.
create table public.discord_connect_tickets (
  digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
  discord_id text check (discord_id ~ '^[0-9]{17,20}$'),
  guild_id text check (guild_id ~ '^[0-9]{17,20}$'),
  channel_id text check (channel_id ~ '^[0-9]{17,20}$'),
  expires_at timestamptz not null,
  user_id uuid references auth.users(id) on delete cascade,
  delegated_token text,
  token_expires_at timestamptz,
  state_digest text,
  created_at timestamptz not null default now()
);
create index discord_connect_tickets_discord_idx on public.discord_connect_tickets(discord_id);
create index discord_connect_tickets_expiry_idx on public.discord_connect_tickets(expires_at);
alter table public.discord_connect_tickets enable row level security;
revoke all on public.discord_connect_tickets from anon, authenticated;
grant all on public.discord_connect_tickets to service_role;
