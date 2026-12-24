-- Roforge Studio | credenciais Roblox mantidas criptografadas no backend.
create table public.studio_roblox_oauth_states (
  state_hash text primary key check(state_hash ~ '^[a-f0-9]{64}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.studio_roblox_accounts (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  roblox_user_id text not null check(roblox_user_id ~ '^[1-9][0-9]{0,19}$'),
  access_cipher text not null,
  refresh_cipher text not null,
  expires_at timestamptz not null,
  scopes text not null,
  updated_at timestamptz not null default now()
);
create table public.studio_asset_uploads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  roblox_user_id text not null,
  content_hash text not null check(content_hash ~ '^[a-f0-9]{64}$'),
  asset_type text not null check(asset_type in ('Image','Audio','Video','Animation','Model')),
  name text not null check(char_length(name) between 1 and 100),
  operation_path text check(operation_path is null or operation_path ~ '^operations/[A-Za-z0-9_-]{1,180}$'),
  status text not null default 'uploading' check(status in ('uploading','processing','completed','failed')),
  asset_id text check(asset_id is null or asset_id ~ '^[1-9][0-9]{0,19}$'),
  moderation_state text,
  error_message text check(error_message is null or char_length(error_message)<=400),
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id,roblox_user_id,asset_type,content_hash)
);
create table public.studio_asset_bindings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  upload_id uuid not null references public.studio_asset_uploads(id) on delete cascade,
  session_id uuid not null references public.studio_sessions(id) on delete cascade,
  document_id uuid not null,
  node_id text not null check(char_length(node_id) between 1 and 100),
  property text not null check(property in ('Image','SoundId','AnimationId','Video','Texture','ColorMap','NormalMap','RoughnessMap','MetalnessMap','MeshId','Asset')),
  part_id text check(part_id is null or char_length(part_id)<=64),
  queued_at timestamptz,
  created_at timestamptz not null default now()
);
create index studio_asset_status_by_owner on public.studio_asset_uploads(owner_id,status,checked_at);
create index studio_asset_bind_by_upload on public.studio_asset_bindings(upload_id,queued_at);
alter table public.studio_roblox_oauth_states enable row level security;
alter table public.studio_roblox_accounts enable row level security;
alter table public.studio_asset_uploads enable row level security;
alter table public.studio_asset_bindings enable row level security;
-- Tabelas confidenciais sem grants a authenticated ou anon. Acesso apenas pelo service-role server-side.
revoke all on public.studio_roblox_oauth_states,public.studio_roblox_accounts,
  public.studio_asset_uploads,public.studio_asset_bindings from anon,authenticated;
