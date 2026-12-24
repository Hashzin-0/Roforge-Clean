-- Roforge MCP: isolated authenticated editor tabs, pinned target and independent job lanes.
create table public.mcp_editor_sessions (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.ui_projects(id) on delete set null,
  engine text not null default '2d' check (engine in ('2d','3d')),
  selected_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(selected_ids)='array' and octet_length(selected_ids::text)<=8192),
  is_focused boolean not null default false,
  last_focused_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint mcp_session_project_owned check (project_id is null or project_id <> '00000000-0000-0000-0000-000000000000'::uuid)
);
create index mcp_sessions_recent on public.mcp_editor_sessions(owner_id, last_seen_at desc);
create table public.mcp_session_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  session_id uuid references public.mcp_editor_sessions(id) on delete set null,
  updated_at timestamptz not null default now()
);
create table public.mcp_tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.mcp_editor_sessions(id) on delete cascade,
  request_id uuid not null default gen_random_uuid(),
  lane text not null check (lane in ('main','aux')),
  kind text not null check (kind in ('edit','asset_search','inspect','undo','save','test','export')),
  status text not null default 'queued' check (status in ('queued','running','paused','completed','failed','cancelled')),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=1600000),
  result_json jsonb check (result_json is null or octet_length(result_json::text)<=1900000),
  error_message text check (error_message is null or char_length(error_message)<=2000),
  pause_requested boolean not null default false,
  cancel_requested boolean not null default false,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index mcp_tasks_queue on public.mcp_tasks(session_id,status,lane,created_at);
create index mcp_tasks_owner on public.mcp_tasks(owner_id,created_at desc);
create trigger roforge_mcp_pins_updated before update on public.mcp_session_pins for each row execute function private.touch_updated_at();
create trigger roforge_mcp_tasks_updated before update on public.mcp_tasks for each row execute function private.touch_updated_at();
alter table public.mcp_editor_sessions enable row level security;
alter table public.mcp_session_pins enable row level security;
alter table public.mcp_tasks enable row level security;
create policy mcp_sessions_read on public.mcp_editor_sessions for select to authenticated using (owner_id = (select auth.uid()));
create policy mcp_sessions_insert on public.mcp_editor_sessions for insert to authenticated with check (owner_id = (select auth.uid()) and (project_id is null or exists (select 1 from public.ui_projects p where p.id=project_id and p.owner_id=(select auth.uid()))));
create policy mcp_sessions_update on public.mcp_editor_sessions for update to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()) and (project_id is null or exists (select 1 from public.ui_projects p where p.id=project_id and p.owner_id=(select auth.uid()))));
create policy mcp_sessions_delete on public.mcp_editor_sessions for delete to authenticated using (owner_id=(select auth.uid()));
create policy mcp_pins_read on public.mcp_session_pins for select to authenticated using (user_id=(select auth.uid()));
create policy mcp_pins_insert on public.mcp_session_pins for insert to authenticated with check (user_id=(select auth.uid()) and (session_id is null or exists(select 1 from public.mcp_editor_sessions s where s.id=session_id and s.owner_id=(select auth.uid()))));
create policy mcp_pins_update on public.mcp_session_pins for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()) and (session_id is null or exists(select 1 from public.mcp_editor_sessions s where s.id=session_id and s.owner_id=(select auth.uid()))));
create policy mcp_tasks_read on public.mcp_tasks for select to authenticated using (owner_id=(select auth.uid()));
create policy mcp_tasks_insert on public.mcp_tasks for insert to authenticated with check (owner_id=(select auth.uid()) and exists(select 1 from public.mcp_editor_sessions s where s.id=session_id and s.owner_id=(select auth.uid())));
create policy mcp_tasks_update on public.mcp_tasks for update to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()) and exists(select 1 from public.mcp_editor_sessions s where s.id=session_id and s.owner_id=(select auth.uid())));
revoke all on public.mcp_editor_sessions,public.mcp_session_pins,public.mcp_tasks from anon;
grant select,insert,update,delete on public.mcp_editor_sessions to authenticated;
grant select,insert,update on public.mcp_session_pins to authenticated;
grant select,insert,update on public.mcp_tasks to authenticated;
alter publication supabase_realtime add table public.mcp_tasks;
