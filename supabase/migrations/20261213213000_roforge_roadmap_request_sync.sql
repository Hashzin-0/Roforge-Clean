-- Link progress to request statuses without redefining the three existing request pages.
create unique index community_roadmap_unique_request
 on public.community_roadmap_items(request_thread_id) where request_thread_id is not null;
create or replace function private.community_sync_roadmap_request()
returns trigger language plpgsql set search_path = '' as $$
begin
 if new.request_thread_id is not null and new.status in ('in_progress','completed')
    and (tg_op='INSERT' or new.status is distinct from old.status) then
   update public.community_threads set status=case when new.status='completed' then 'completed' else 'in_progress' end
   where id=new.request_thread_id and kind='request'
     and status not in ('duplicate','rejected','completed');
 end if;
 return new;
end $$;
create trigger community_roadmap_request_sync
 after insert or update of status on public.community_roadmap_items
 for each row execute function private.community_sync_roadmap_request();
