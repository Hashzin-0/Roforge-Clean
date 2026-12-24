create table if not exists public.studio_connection_requests (
  id uuid primary key default gen_random_uuid(),
  device_hash text not null unique check (char_length(device_hash) = 64),
  studio_name text not null check (char_length(studio_name) between 1 and 100),
  expires_at timestamptz not null default now() + interval '10 minutes',
  session_id uuid references public.studio_sessions(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.studio_connection_requests enable row level security;
revoke all on public.studio_connection_requests from public, anon, authenticated;
grant all on public.studio_connection_requests to service_role;

create or replace function public.approve_studio_connection(p_request_id uuid, p_owner_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare req public.studio_connection_requests%rowtype; sid uuid;
begin
  select * into req from public.studio_connection_requests
    where id = p_request_id and expires_at > now() for update;
  if not found then raise exception 'CONNECTION_EXPIRED'; end if;
  if req.session_id is not null then raise exception 'CONNECTION_ALREADY_APPROVED'; end if;
  insert into public.studio_sessions(owner_id, studio_name, token_hash)
    values (p_owner_id, req.studio_name, req.device_hash) returning id into sid;
  update public.studio_connection_requests set session_id = sid where id = req.id;
  return sid;
end;
$$;
revoke all on function public.approve_studio_connection(uuid,uuid) from public, anon, authenticated;
grant execute on function public.approve_studio_connection(uuid,uuid) to service_role;
