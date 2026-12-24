-- Store a short-lived encrypted PKCE verifier with the one-time OAuth state.
alter table public.studio_roblox_oauth_states
  add column if not exists code_verifier_cipher text;

comment on column public.studio_roblox_oauth_states.code_verifier_cipher is
  'AES-256-GCM encrypted PKCE verifier; cleared when the callback consumes the state.';

