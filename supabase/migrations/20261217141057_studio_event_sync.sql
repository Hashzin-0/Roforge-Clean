-- Only invalidation signals travel over public Studio channels. All data reads
-- continue to require the existing Studio bearer token.
drop policy if exists "roforge studio account events" on realtime.messages;
create policy "roforge studio account events"
on realtime.messages for select to authenticated
using (
  extension = 'broadcast'
  and (select realtime.topic()) = 'roforge-studio-user:' || (select auth.uid())::text
);

create or replace function public.roforge_studio_emit_user(p_owner uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_owner is not null then
    perform realtime.send('{}'::jsonb, 'changed', 'roforge-studio-user:' || p_owner::text, true);
  end if;
end;
$$;
create or replace function public.roforge_studio_emit_session(p_session uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  select token_hash into h from public.studio_sessions where id = p_session;
  if h is not null then
    perform realtime.send('{}'::jsonb, 'changed', 'roforge-studio:' || h, false);
  end if;
end;
$$;
create or replace function public.roforge_studio_signal_trigger()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record; v_owner uuid;
begin
  if tg_table_name = 'studio_sessions' then
    if tg_op = 'INSERT' then
      perform public.roforge_studio_emit_user(new.owner_id);
    elsif tg_op = 'DELETE' then
      perform public.roforge_studio_emit_user(old.owner_id);
      perform realtime.send('{}'::jsonb, 'session_revoked', 'roforge-studio:' || old.token_hash, false);
    else
      if new.enabled is distinct from old.enabled or new.studio_name is distinct from old.studio_name then
        perform public.roforge_studio_emit_user(new.owner_id);
      end if;
      if new.enabled is distinct from old.enabled and not new.enabled then
        perform realtime.send('{}'::jsonb, 'session_revoked', 'roforge-studio:' || new.token_hash, false);
      elsif new.enabled is distinct from old.enabled or new.project_id is distinct from old.project_id then
        perform realtime.send('{}'::jsonb, 'changed', 'roforge-studio:' || new.token_hash, false);
      end if;
    end if;
  elsif tg_table_name = 'studio_commands' then
    if new.status = 'queued' then
      if tg_op = 'INSERT' then
        perform public.roforge_studio_emit_session(new.session_id);
      elsif old.status is distinct from new.status then
        perform public.roforge_studio_emit_session(new.session_id);
      end if;
    end if;
  elsif tg_table_name = 'ui_projects' then
    if new.live_revision is distinct from old.live_revision and new.live_session_id is not null then
      perform public.roforge_studio_emit_session(new.live_session_id);
    end if;
  elsif tg_table_name = 'studio_roblox_accounts' then
    if tg_op = 'UPDATE' then
      if new.roblox_user_id is not distinct from old.roblox_user_id
        and new.roblox_display_name is not distinct from old.roblox_display_name
        and new.roblox_username is not distinct from old.roblox_username then return null; end if;
    end if;
    if tg_op = 'DELETE' then v_owner := old.owner_id; else v_owner := new.owner_id; end if;
    perform public.roforge_studio_emit_user(v_owner);
    for r in select token_hash from public.studio_sessions where owner_id = v_owner and enabled loop
      perform realtime.send('{}'::jsonb, 'account_changed', 'roforge-studio:' || r.token_hash, false);
    end loop;
  elsif tg_table_name = 'studio_connection_requests' then
    if new.session_id is not null and new.session_id is distinct from old.session_id then
      perform realtime.send('{}'::jsonb, 'changed', 'roforge-pair:' || new.device_hash, false);
    end if;
  elsif tg_table_name = 'studio_roblox_oauth_states' then
    if new.completed_at is not null and new.completed_at is distinct from old.completed_at then
      perform realtime.send('{}'::jsonb, 'changed', 'roforge-oauth:' || new.state_hash, false);
    end if;
  end if;
  return null;
end;
$$;
revoke all on function public.roforge_studio_emit_user(uuid) from public, anon, authenticated;
revoke all on function public.roforge_studio_emit_session(uuid) from public, anon, authenticated;
revoke all on function public.roforge_studio_signal_trigger() from public, anon, authenticated;

drop trigger if exists roforge_studio_sessions_signal on public.studio_sessions;
create trigger roforge_studio_sessions_signal after insert or update or delete on public.studio_sessions
for each row execute function public.roforge_studio_signal_trigger();
drop trigger if exists roforge_studio_commands_signal on public.studio_commands;
create trigger roforge_studio_commands_signal after insert or update of status on public.studio_commands
for each row execute function public.roforge_studio_signal_trigger();
drop trigger if exists roforge_studio_projects_signal on public.ui_projects;
create trigger roforge_studio_projects_signal after update of live_revision on public.ui_projects
for each row execute function public.roforge_studio_signal_trigger();
drop trigger if exists roforge_studio_accounts_signal on public.studio_roblox_accounts;
create trigger roforge_studio_accounts_signal after insert or update or delete on public.studio_roblox_accounts
for each row execute function public.roforge_studio_signal_trigger();
drop trigger if exists roforge_studio_pair_signal on public.studio_connection_requests;
create trigger roforge_studio_pair_signal after update of session_id on public.studio_connection_requests
for each row execute function public.roforge_studio_signal_trigger();
drop trigger if exists roforge_studio_oauth_signal on public.studio_roblox_oauth_states;
create trigger roforge_studio_oauth_signal after update of completed_at on public.studio_roblox_oauth_states
for each row execute function public.roforge_studio_signal_trigger();
