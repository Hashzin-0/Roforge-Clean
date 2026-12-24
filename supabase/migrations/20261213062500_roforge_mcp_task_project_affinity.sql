alter table public.mcp_tasks add column if not exists project_id uuid references public.ui_projects(id) on delete set null;
create index if not exists mcp_tasks_project on public.mcp_tasks(owner_id,project_id) where project_id is not null;
