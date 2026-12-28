-- The existing vote tables remain authoritative. Backfill once, then write
-- at most two counter rows in the vote's own transaction. Do not count votes
-- or rank complete partitions on a catalog read.
create table public.catalog_hype_totals (
 resource_key text primary key,
 resource_kind text not null,
 hypes integer not null check (hypes>=0)
);
alter table public.catalog_hype_totals enable row level security;
revoke all on public.catalog_hype_totals from public,anon,authenticated;
grant select on public.catalog_hype_totals to service_role;

create index catalog_hype_totals_rank_idx on public.catalog_hype_totals
 (resource_kind,hypes desc,resource_key collate "C") where hypes>0;

-- Hold these locks through this migration's transaction so no vote can be
-- missed between backfill and trigger creation.
lock table public.catalog_public_hypes,public.community_reactions in share row exclusive mode;
insert into public.catalog_hype_totals(resource_key,resource_kind,hypes)
select c.resource_key,split_part(c.resource_key,':',2),count(*)::integer
 from public.catalog_public_hypes c group by c.resource_key
union all
select 'community:'||s.id,s.kind,count(*)::integer from public.community_reactions r
 join public.community_submissions s on s.id=r.submission_id where r.kind='hype' group by s.id,s.kind;

-- Trigger-only function: never callable via the exposed API. It also runs
-- when Auth deletes votes by FK cascade. A zero is safe to leave in place and
-- stays out of the ranking's partial index; there is no delete/upsert race.
create function private.adjust_catalog_hype_total() returns trigger
language plpgsql security definer set search_path='' as $$
declare previous_key text; next_key text; next_kind text;
begin
 if tg_table_name='catalog_public_hypes' then
  if tg_op<>'INSERT' then previous_key:=old.resource_key; end if;
  if tg_op<>'DELETE' then
   next_key:=new.resource_key; next_kind:=split_part(new.resource_key,':',2);
  end if;
 else
  if tg_op<>'INSERT' and old.kind='hype' then previous_key:='community:'||old.submission_id; end if;
  if tg_op<>'DELETE' and new.kind='hype' then
   select kind into next_kind from public.community_submissions where id=new.submission_id;
   if next_kind is not null then next_key:='community:'||new.submission_id; end if;
  end if;
 end if;
 if previous_key is not distinct from next_key then return null; end if;
 if previous_key is not null then
  update public.catalog_hype_totals set hypes=hypes-1 where resource_key=previous_key;
 end if;
 if next_key is not null then
  insert into public.catalog_hype_totals as t(resource_key,resource_kind,hypes) values(next_key,next_kind,1)
  on conflict(resource_key) do update set hypes=t.hypes+1;
 end if;
 return null;
end $$;
revoke all on function private.adjust_catalog_hype_total() from public,anon,authenticated,service_role;

create trigger catalog_native_hype_totals after insert or update or delete on public.catalog_public_hypes
 for each row execute function private.adjust_catalog_hype_total();
create trigger catalog_community_hype_totals after insert or update or delete on public.community_reactions
 for each row execute function private.adjust_catalog_hype_total();

-- Preserve the service RPC and sample window contract. Filter current
-- approval/release state before paging, not when writing the totals.
create or replace function public.read_catalog_hype(p_kinds text[],p_offset integer,p_limit integer)
returns table(resource_key text,resource_kind text,hypes integer,entry jsonb)
language sql stable security invoker set search_path='' as $$
 select ranked.resource_key,ranked.resource_kind,ranked.hypes,
  case when s.id is null then null else jsonb_build_object(
   'id',s.id,'title',s.title,'description',s.description,'category',s.category,
   'tags',s.tags,'source_url',s.source_url,'audit_status',s.audit_status,
   'review_count',coalesce(m.review_count,0),'efficacy',coalesce(m.efficacy,0),
   'positive_reviews',coalesce(m.positive_reviews,0),'negative_reviews',coalesce(m.negative_reviews,0),
   'author',case when p.id is null then null else jsonb_build_object(
     'display_name',p.display_name,'username',p.username,'avatar_url',p.avatar_url) end
  ) end as entry
 from (select distinct k from unnest(p_kinds) as kinds(k)) kind
 cross join lateral (
  select t.resource_key,t.resource_kind,t.hypes,sub.id as submission_id
  from public.catalog_hype_totals t
  left join public.community_submissions sub on sub.id=case
   when left(t.resource_key,10)='community:' then substring(t.resource_key,11)::uuid end
   and sub.status='approved' and sub.availability='available'
  where t.resource_kind=kind.k and t.hypes>0
   and (left(t.resource_key,8)='catalog:' or sub.id is not null)
  order by t.hypes desc,t.resource_key collate "C"
  limit least(24,greatest(1,p_limit)) offset greatest(0,p_offset)
 ) ranked
 left join public.community_submissions s on s.id=ranked.submission_id
 left join public.community_metrics m on m.submission_id=ranked.submission_id
 left join public.profiles p on p.id=s.owner_id
 order by ranked.resource_kind,ranked.hypes desc,ranked.resource_key collate "C"
$$;
