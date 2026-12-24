alter table public.studio_roblox_accounts
  add column if not exists roblox_display_name text,
  add column if not exists roblox_username text;

comment on column public.studio_roblox_accounts.roblox_display_name is
  'Mutable display label from Roblox OpenID Connect; identity remains roblox_user_id.';

alter table public.studio_roblox_oauth_states
  add column if not exists completed_at timestamptz;
