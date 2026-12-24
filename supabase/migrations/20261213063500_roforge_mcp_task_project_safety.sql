-- Strict task project ownership and safe behavior when an editor project is deleted.
drop policy if exists mcp_tasks_insert on public.mcp_tasks;
create policy mcp_tasks_insert on public.mcp_tasks for insert to authenticated
with check (owner_id=(select auth.uid())
  and exists(select 1 from public.mcp_editor_sessions s where s.id=session_id and s.owner_id=(select auth.uid()))
  and (project_id is null or exists(select 1 from public.ui_projects p where p.id=project_id and p.owner_id=(select auth.uid()))));
drop policy if exists mcp_tasks_update on public.mcp_tasks;
create policy mcp_tasks_update on public.mcp_tasks for update to authenticated
using (owner_id=(select auth.uid()))
with check (owner_id=(select auth.uid())
  and exists(select 1 from public.mcp_editor_sessions s where s.id=session_id and s.owner_id=(select auth.uid()))
  and (project_id is null or exists(select 1 from public.ui_projects p where p.id=project_id and p.owner_id=(select auth.uid()))));
create or replace function private.stop_mcp_tasks_on_project_delete()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.mcp_tasks
  set status=case when status='running' then 'running' else 'cancelled' end,
      cancel_requested=true,completed_at=case when status='running' then null else now() end,
      error_message='Projeto original excluído.'
  where project_id=old.id and status in ('scheduled','queued','paused','running');
  return old;
end; $$;
revoke all on function private.stop_mcp_tasks_on_project_delete() from public,anon,authenticated;
drop trigger if exists roforge_mcp_project_delete on public.ui_projects;
create trigger roforge_mcp_project_delete before delete on public.ui_projects
for each row execute function private.stop_mcp_tasks_on_project_delete();
