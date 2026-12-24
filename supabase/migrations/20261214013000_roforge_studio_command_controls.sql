-- Roforge Studio: pausar/retomar comandos individuais antes da execução.
alter table public.studio_commands drop constraint if exists studio_commands_status_check;
alter table public.studio_commands add constraint studio_commands_status_check
  check(status in ('queued','paused','running','completed','failed','cancelled'));
create index if not exists studio_commands_paused on public.studio_commands(owner_id,created_at) where status='paused';
