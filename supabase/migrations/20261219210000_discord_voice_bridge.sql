create table public.discord_voice_policies (
  guild_id text primary key check (guild_id ~ '^[0-9]{17,20}$'),
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
create table public.discord_voice_consents (
  guild_id text not null check (guild_id ~ '^[0-9]{17,20}$'),
  discord_id text not null check (discord_id ~ '^[0-9]{17,20}$'),
  version integer not null default 1,
  consented_at timestamptz not null default now(),
  primary key(guild_id,discord_id)
);
create table public.discord_voice_holds (
  guild_id text not null, discord_id text not null, channel_id text not null,
  muted boolean not null, deafened boolean not null,
  primary key(guild_id,discord_id)
);
create table public.discord_link_codes (
  digest text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);
create table public.discord_accounts (
  discord_id text primary key check (discord_id ~ '^[0-9]{17,20}$'),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  linked_at timestamptz not null default now()
);
create table public.discord_voice_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  elements jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.discord_voice_policies enable row level security;
alter table public.discord_voice_consents enable row level security;
alter table public.discord_voice_holds enable row level security;
alter table public.discord_link_codes enable row level security;
alter table public.discord_accounts enable row level security;
alter table public.discord_voice_drafts enable row level security;
revoke all on public.discord_voice_policies,public.discord_voice_consents,public.discord_voice_holds,
 public.discord_link_codes,public.discord_accounts,public.discord_voice_drafts from anon,authenticated;
grant all on public.discord_voice_policies,public.discord_voice_consents,public.discord_voice_holds,
 public.discord_link_codes,public.discord_accounts,public.discord_voice_drafts to service_role;
