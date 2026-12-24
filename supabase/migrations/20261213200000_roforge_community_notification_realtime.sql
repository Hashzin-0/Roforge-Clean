-- RLS-scoped live inbox; dedicated audit/security alerts for watched publications.
do $$ begin
 if not exists (
  select 1 from pg_publication_tables
   where pubname='supabase_realtime' and schemaname='public' and tablename='community_notifications'
 ) then
  alter publication supabase_realtime add table public.community_notifications;
 end if;
end $$;
create or replace function private.community_notify_security()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if old.status='approved' and new.status='blocked' then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  select w.watcher_id,new.id,'security','Alerta de segurança: '||left(new.title,130),
   'Publicação bloqueada após nova verificação.',new.id::text||':security:'||new.updated_at::text
  from public.community_submission_watches w
  where w.submission_id=new.id and w.on_security and w.watcher_id<>new.owner_id
  on conflict(recipient_id,event_key) do nothing;
 end if;
 return new;
end $$;
revoke all on function private.community_notify_security() from public,anon,authenticated;
create trigger community_notify_security_status after update of status on public.community_submissions
for each row execute function private.community_notify_security();
