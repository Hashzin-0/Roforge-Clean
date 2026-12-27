-- Precompute public related items when catalog metadata changes, never when a tab opens.
create table private.community_reference_tags (
 tag text not null,
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 published_at timestamptz not null,
 primary key (tag, submission_id)
);
create index community_reference_tag_order_idx on private.community_reference_tags(tag,published_at desc,submission_id desc);
create index community_reference_submission_idx on private.community_reference_tags(submission_id);
create table private.community_reference_suggestions (
 source_id uuid not null references public.community_submissions(id) on delete cascade,
 target_id uuid not null references public.community_submissions(id) on delete cascade,
 position smallint not null check(position between 1 and 16),
 shared_tags text[] not null,
 primary key(source_id,position),
 check(source_id<>target_id)
);
create index community_reference_target_idx on private.community_reference_suggestions(target_id);
alter table private.community_reference_tags enable row level security;
alter table private.community_reference_suggestions enable row level security;
revoke all on private.community_reference_tags,private.community_reference_suggestions from public,anon,authenticated,service_role;

create table private.community_reference_refresh_state (
 singleton boolean primary key default true check(singleton),
 last_submission_id uuid,
 generation bigint not null default 0,
 sweep_generation bigint not null default 0,
 completed_generation bigint not null default 0
);
insert into private.community_reference_refresh_state(singleton) values(true);
alter table private.community_reference_refresh_state enable row level security;
revoke all on private.community_reference_refresh_state from public,anon,authenticated,service_role;

create function private.community_reference_normalized_tags(p_tags text[]) returns setof text
language sql immutable set search_path='' as $$
 select distinct lower(btrim(t))
 from unnest(coalesce(p_tags,'{}'::text[])) with ordinality as x(t, n)
 where n<=12 and char_length(btrim(t)) between 1 and 40;
$$;

create function private.community_prepare_reference_suggestions(p_id uuid) returns void
language plpgsql set search_path='' as $$
begin
 delete from private.community_reference_suggestions where source_id=p_id;
 insert into private.community_reference_suggestions(source_id,target_id,position,shared_tags)
 with source as (
  select id,kind,category from public.community_submissions
  where id=p_id and status='approved' and availability='available' and published_at is not null
 ), candidates as (
  select distinct candidates.submission_id from private.community_reference_tags st
  cross join lateral (
   select t.submission_id from private.community_reference_tags t
   where t.tag=st.tag and t.submission_id<>p_id
   order by t.published_at desc,t.submission_id desc limit 16
  ) candidates where st.submission_id=p_id
 ), ranked as (
  select e.id,e.title,m.shared_tags,cardinality(m.shared_tags)*3
    + case when lower(s.category)=lower(e.category) then 2 else 0 end
    + case when s.kind<>e.kind then 1 else 0 end as score
  from source s cross join candidates c
  join public.community_submissions e on e.id=c.submission_id
  cross join lateral (
   select array_agg(t.tag order by t.tag) as shared_tags
   from private.community_reference_tags t join private.community_reference_tags st on t.tag=st.tag
   where t.submission_id=e.id and st.submission_id=p_id
  ) m
  where e.status='approved' and e.availability='available' and e.published_at is not null
   and cardinality(m.shared_tags)>0
  order by score desc,e.title,e.id limit 16
 )
 select p_id,r.id,row_number() over(order by r.score desc,r.title,r.id)::smallint,r.shared_tags from ranked r;
end;
$$;

create function private.community_lock_reference_writes() returns trigger
language plpgsql set search_path='' as $$
begin
 -- Acquire before locking submission rows; individual catalog readers take no lock.
 perform pg_advisory_xact_lock(874305,1);
 return null;
end;
$$;

create function private.community_update_reference_suggestions() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 affected_tags text[]:='{}';
 target uuid;
 source_id uuid;
 was_public boolean:=false;
 is_public boolean:=false;
begin
 if tg_op<>'INSERT' then
  was_public:=old.status='approved' and old.availability='available' and old.published_at is not null;
  source_id:=old.id;
  if was_public then
   affected_tags:=array(select x from private.community_reference_normalized_tags(old.tags) x);
  end if;
 end if;
 if tg_op<>'DELETE' then
  is_public:=new.status='approved' and new.availability='available' and new.published_at is not null;
  source_id:=new.id;
  if is_public then
   affected_tags:=affected_tags||array(select x from private.community_reference_normalized_tags(new.tags) x);
  end if;
 end if;
 if not (was_public or is_public) then return null; end if;
 if tg_op='UPDATE' then
  if (old.tags,old.title,old.category,old.kind,old.published_at,old.status,old.availability)
   is not distinct from (new.tags,new.title,new.category,new.kind,new.published_at,new.status,new.availability)
   then return null; end if;
 end if;

 delete from private.community_reference_tags t where t.submission_id=source_id;
 if is_public then
  insert into private.community_reference_tags(tag,submission_id,published_at)
   select t,source_id,new.published_at from private.community_reference_normalized_tags(new.tags) t;
 end if;
 perform private.community_prepare_reference_suggestions(source_id);
 -- The source is exact; nearby lists refresh only within the bounded tag windows
 -- (12 old + 12 new tags, 8 neighbors per tag). Public reads additionally filter stale rows.
 for target in
  select distinct c.submission_id from (select distinct unnest(affected_tags) as tag) a
  cross join lateral (
   select t.submission_id from private.community_reference_tags t
   where t.tag=a.tag and t.submission_id<>source_id
   order by t.published_at desc,t.submission_id desc limit 8
  ) c
 loop
  perform private.community_prepare_reference_suggestions(target);
 end loop;
 update private.community_reference_refresh_state set generation=generation+1 where singleton;
 return null;
end;
$$;

revoke all on function private.community_reference_normalized_tags(text[]),
 private.community_prepare_reference_suggestions(uuid),private.community_lock_reference_writes(),
 private.community_update_reference_suggestions()
 from public,anon,authenticated,service_role;

-- Keep publication changes out until this transactional migration installs its triggers.
lock table public.community_submissions in share row exclusive mode;

-- One-time backfill: build the bounded, indexed tag rows before ranking every existing public item.
insert into private.community_reference_tags(tag,submission_id,published_at)
select t,s.id,s.published_at from public.community_submissions s
cross join lateral private.community_reference_normalized_tags(s.tags) t
where s.status='approved' and s.availability='available' and s.published_at is not null;
do $$
declare item uuid;
begin
 for item in select distinct t.submission_id from private.community_reference_tags t loop
  perform private.community_prepare_reference_suggestions(item);
 end loop;
end;
$$;

create trigger community_lock_reference_writes
before insert or delete or update of tags,title,category,kind,published_at,status,availability on public.community_submissions
for each statement execute function private.community_lock_reference_writes();

create trigger community_update_reference_suggestions
after insert or delete or update of tags,title,category,kind,published_at,status,availability on public.community_submissions
for each row execute function private.community_update_reference_suggestions();

create function public.catalog_related_community_suggestions(p_source_id uuid)
returns table(id uuid,owner_id uuid,kind text,title text,description text,category text,tags text[],version text,source_url text,shared_tags text[])
language sql stable security definer set search_path='' as $$
 select e.id,e.owner_id,e.kind,e.title,e.description,e.category,e.tags,e.version,e.source_url,r.shared_tags
 from private.community_reference_suggestions r
 join public.community_submissions s on s.id=r.source_id
 join public.community_submissions e on e.id=r.target_id
 where r.source_id=p_source_id
  and s.status='approved' and s.availability='available' and s.published_at is not null
  and e.status='approved' and e.availability='available' and e.published_at is not null
  -- If an updated item was outside the bounded write window, do not serve stale tags.
  and not exists (
   select 1 from unnest(r.shared_tags) as x(tag) where
    not exists(select 1 from private.community_reference_tags t where t.submission_id=e.id and t.tag=x.tag)
    or not exists(select 1 from private.community_reference_tags t where t.submission_id=s.id and t.tag=x.tag)
  )
 order by r.position limit 8;
$$;
revoke all on function public.catalog_related_community_suggestions(uuid) from public,anon,authenticated;
grant execute on function public.catalog_related_community_suggestions(uuid) to service_role;

-- Revisit sources outside the immediate neighbor window in bounded background batches.
-- A persisted keyset cursor lets items progress even when nobody visits the site.
create function private.community_reference_refresh_batch(p_limit integer default 64) returns integer
language plpgsql set search_path='' as $$
declare
 previous uuid;
 generation_at_start bigint;
 active_generation bigint;
 completed bigint;
 item uuid;
 processed integer:=0;
 cap integer:=least(128,greatest(1,coalesce(p_limit,64)));
begin
 -- Yield to a concurrent publication; the scheduler retries on the next tick.
 if not pg_try_advisory_xact_lock(874305,1) then return 0; end if;
 select s.last_submission_id,s.generation,s.sweep_generation,s.completed_generation
 into previous,generation_at_start,active_generation,completed
 from private.community_reference_refresh_state s where singleton;
 if generation_at_start=completed then return 0; end if;
 if previous is null then active_generation:=generation_at_start; end if;
 for item in
  (select distinct t.submission_id from private.community_reference_tags t
    where previous is null order by t.submission_id limit cap)
  union all
  (select distinct t.submission_id from private.community_reference_tags t
    where t.submission_id>previous order by t.submission_id limit cap)
  order by submission_id
 loop
  perform private.community_prepare_reference_suggestions(item);
  previous:=item;
  processed:=processed+1;
 end loop;
 update private.community_reference_refresh_state
 set last_submission_id=case when processed<cap then null else previous end,
     sweep_generation=active_generation,
     completed_generation=case when processed<cap then active_generation else completed end
 where singleton;
 return processed;
end;
$$;
revoke all on function private.community_reference_refresh_batch(integer) from public,anon,authenticated,service_role;

do $$
begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
  perform cron.schedule('roforge-community-reference-refresh','* * * * *',
   'select private.community_reference_refresh_batch(64);');
 end if;
end;
$$;
