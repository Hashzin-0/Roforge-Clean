create or replace function private.security_usage_count_once()
returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.security_usage_totals(resource_key,unique_users,updated_at)
 values(new.resource_key,1,now())
 on conflict(resource_key) do update set unique_users=public.security_usage_totals.unique_users+1,updated_at=now();
 return new;
end $$;
create trigger security_usage_count_once after insert on public.security_usage_unique
 for each row execute function private.security_usage_count_once();
-- A reputation score is intentionally derived from verified signals rather than editable user metadata.
create or replace view public.security_reputation_public with (security_invoker=true) as
select p.id as user_id,
 count(distinct s.id) filter(where s.status='approved')::integer as approved_publications
from public.profiles p left join public.community_submissions s on s.owner_id=p.id
group by p.id;
grant select on public.security_reputation_public to anon,authenticated;
-- Ensure report eligibility doesn't depend on anonymous reporters after erasure.
create or replace function private.security_report_guard() returns trigger language plpgsql set search_path='' as $$
declare owner_uuid uuid; state_now text;
begin
 if new.user_id is null then raise exception 'REPORTER_REQUIRED'; end if;
 select owner_id,status into owner_uuid,state_now from public.community_submissions where id=new.submission_id for update;
 if new.user_id=owner_uuid then raise exception 'SELF_REPORT_FORBIDDEN'; end if;
 if state_now<>'approved' then raise exception 'RESOURCE_NOT_REPORTABLE'; end if;
 return new;
end $$;
-- Explicitly deny public direct invocation of schema-private triggers.
