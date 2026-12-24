-- Executar dentro do Supabase; banco roda o cron, nunca a Vercel.
create extension if not exists pg_cron with schema pg_catalog;
alter table public.mcp_tasks drop constraint if exists mcp_tasks_status_check;
alter table public.mcp_tasks add constraint mcp_tasks_status_check check (status in ('scheduled','queued','running','paused','completed','failed','cancelled'));
alter table public.mcp_tasks add column if not exists run_at timestamptz;
create index if not exists mcp_tasks_due on public.mcp_tasks(run_at) where status='scheduled';
select cron.schedule('roforge-mcp-task-wakeup','* * * * *',$cron$
  update public.mcp_tasks set status='queued' where status='scheduled' and run_at<=now() and not cancel_requested and not pause_requested;
  update public.mcp_tasks set status='paused',pause_requested=false,error_message='Execução interrompida: retome a tarefa para tentar novamente.' where status='running' and started_at < now() - interval '5 minutes';
$cron$);
