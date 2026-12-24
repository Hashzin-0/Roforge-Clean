create index if not exists mcp_editor_sessions_project_fk_idx on public.mcp_editor_sessions(project_id) where project_id is not null;
create index if not exists mcp_session_pins_session_fk_idx on public.mcp_session_pins(session_id) where session_id is not null;
create index if not exists mcp_tasks_project_fk_idx on public.mcp_tasks(project_id) where project_id is not null;
