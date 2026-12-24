-- Owners should receive new request and discussion alerts without following their own package.
create or replace function private.community_notify_thread_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
declare owner_id uuid;
declare state text;
begin
 select e.owner_id,e.status into owner_id,state
 from public.community_submissions e where e.id=new.submission_id;
 if state='approved' and owner_id is not null and owner_id<>new.author_id then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  values(owner_id,new.submission_id,
   case when new.kind='request' then 'request_created' else 'discussion_created' end,
   left(new.title,160),'Nova solicitação na sua publicação',new.id::text||':created')
  on conflict(recipient_id,event_key) do nothing;
 end if;
 return new;
end $$;
revoke all on function private.community_notify_thread_owner() from public,anon,authenticated;
create trigger community_notify_thread_owner after insert on public.community_threads
for each row execute function private.community_notify_thread_owner();
