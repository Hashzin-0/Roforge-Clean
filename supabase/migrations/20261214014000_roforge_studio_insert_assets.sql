-- Roforge Studio: comandos de inserção segura de assets com IDs Roblox autorizados.
alter table public.studio_commands drop constraint if exists studio_commands_kind_check;
alter table public.studio_commands add constraint studio_commands_kind_check
  check(kind in ('build','patch','insert_asset'));
