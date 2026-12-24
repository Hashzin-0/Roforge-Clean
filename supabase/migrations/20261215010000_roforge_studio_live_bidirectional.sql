-- Link a Studio session to the same saved UI project used by the web editor.
alter table public.studio_sessions
  add column if not exists project_id uuid references public.ui_projects(id) on delete set null,
  add column if not exists last_sync_revision bigint not null default 0 check (last_sync_revision >= 0);

alter table public.ui_projects
  add column if not exists live_revision bigint not null default 0 check (live_revision >= 0),
  add column if not exists live_origin text not null default 'web' check (live_origin in ('web','studio','mcp')),
  add column if not exists live_session_id uuid references public.studio_sessions(id) on delete set null,
  add column if not exists last_live_at timestamptz;

create index if not exists studio_sessions_project_live
  on public.studio_sessions(project_id, last_seen_at desc) where enabled and project_id is not null;
create unique index if not exists studio_sessions_one_live_project
  on public.studio_sessions(project_id) where enabled and project_id is not null;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ui_projects'
  ) then
    alter publication supabase_realtime add table public.ui_projects;
  end if;
end;
$$;

create or replace function public.save_live_ui_project(
  p_id uuid,
  p_expected_revision bigint,
  p_document jsonb
)
returns table(saved_revision bigint)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  next_name text;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if jsonb_typeof(p_document) <> 'object'
    or p_document ->> 'schemaVersion' <> '1.0'
    or octet_length(p_document::text) > 16000000 then
    raise exception 'INVALID_UI_DOCUMENT' using errcode = '22023';
  end if;
  next_name := nullif(btrim(p_document ->> 'name'), '');
  if next_name is null or char_length(next_name) > 100 then
    raise exception 'INVALID_PROJECT_NAME' using errcode = '22023';
  end if;

  return query
  update public.ui_projects as project
  set name = next_name,
      document_json = p_document,
      live_revision = project.live_revision + 1,
      live_origin = 'web',
      last_live_at = now()
  where project.id = p_id
    and project.owner_id = auth.uid()
    and project.live_revision = p_expected_revision
  returning project.live_revision;

  if not found then
    raise exception 'LIVE_REVISION_CONFLICT' using errcode = '40001';
  end if;
end;
$$;

revoke all on function public.save_live_ui_project(uuid,bigint,jsonb) from public, anon;
grant execute on function public.save_live_ui_project(uuid,bigint,jsonb) to authenticated;

create or replace function public.start_studio_live(
  p_owner_id uuid,
  p_session_id uuid,
  p_project_id uuid,
  p_document jsonb
)
returns table(saved_revision bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_session public.studio_sessions%rowtype;
  current_project public.ui_projects%rowtype;
  next_revision bigint;
  next_name text;
begin
  if p_document is null or jsonb_typeof(p_document) <> 'object'
    or p_document ->> 'schemaVersion' <> '1.0'
    or octet_length(p_document::text) > 16000000 then
    raise exception 'INVALID_UI_DOCUMENT' using errcode = '22023';
  end if;
  next_name := nullif(btrim(p_document ->> 'name'), '');
  if next_name is null or char_length(next_name) > 100 then
    raise exception 'INVALID_PROJECT_NAME' using errcode = '22023';
  end if;

  select * into current_session from public.studio_sessions
    where id = p_session_id and owner_id = p_owner_id and enabled for update;
  if not found then raise exception 'STUDIO_SESSION_NOT_FOUND' using errcode = 'P0002'; end if;

  select * into current_project from public.ui_projects
    where id = p_project_id and owner_id = p_owner_id for update;
  if found then
    if current_project.live_session_id is not null and current_project.live_session_id <> p_session_id then
      raise exception 'PROJECT_ALREADY_LIVE' using errcode = '23505';
    end if;
    update public.ui_projects set name = next_name, document_json = p_document,
      live_revision = current_project.live_revision + 1, live_origin = 'mcp',
      live_session_id = p_session_id, last_live_at = now()
      where id = p_project_id and owner_id = p_owner_id
      returning live_revision into next_revision;
  else
    insert into public.ui_projects(id, owner_id, name, document_json, live_revision, live_origin, live_session_id, last_live_at)
      values (p_project_id, p_owner_id, next_name, p_document, 1, 'mcp', p_session_id, now())
      returning live_revision into next_revision;
  end if;

  if current_session.project_id is not null and current_session.project_id <> p_project_id then
    update public.ui_projects set live_session_id = null
      where id = current_session.project_id and owner_id = p_owner_id and live_session_id = p_session_id;
  end if;
  update public.studio_sessions set project_id = p_project_id, last_sync_revision = next_revision
    where id = p_session_id and owner_id = p_owner_id;
  return query select next_revision;
end;
$$;

create or replace function public.end_studio_live(p_owner_id uuid, p_session_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_project uuid;
begin
  select project_id into previous_project from public.studio_sessions
    where id = p_session_id and owner_id = p_owner_id and enabled for update;
  if not found then raise exception 'STUDIO_SESSION_NOT_FOUND' using errcode = 'P0002'; end if;
  update public.studio_sessions set project_id = null, last_sync_revision = 0
    where id = p_session_id and owner_id = p_owner_id and enabled;
  update public.ui_projects set live_session_id = null, live_origin = 'web'
    where id = previous_project and owner_id = p_owner_id and live_session_id = p_session_id;
  return previous_project;
end;
$$;

revoke all on function public.start_studio_live(uuid,uuid,uuid,jsonb) from public, anon, authenticated;
revoke all on function public.end_studio_live(uuid,uuid) from public, anon, authenticated;
grant execute on function public.start_studio_live(uuid,uuid,uuid,jsonb) to service_role;
grant execute on function public.end_studio_live(uuid,uuid) to service_role;
