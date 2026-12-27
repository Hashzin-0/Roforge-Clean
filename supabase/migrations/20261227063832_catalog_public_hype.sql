-- Native catalog cards have no community submission UUID. Store their public
-- hype against the same canonical resource key used by the rest of the catalog.
create table public.catalog_public_hypes (
 resource_key text not null check (length(resource_key) between 12 and 180 and resource_key ~ '^catalog:(skill|agent|mcp|api|diretriz|vault|asset|jailbreak|plugin):[a-z0-9]+(-[a-z0-9]+)*$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(resource_key,user_id)
);
create index catalog_public_hypes_user_id_idx on public.catalog_public_hypes(user_id);
alter table public.catalog_public_hypes enable row level security;
revoke all on public.catalog_public_hypes from public, anon, authenticated;
grant select, insert, delete on public.catalog_public_hypes to service_role;

alter table public.security_behavior_events add column catalog_resource_key text
  check (catalog_resource_key is null or (resource_id is null
    and length(catalog_resource_key) between 12 and 180
    and catalog_resource_key ~ '^catalog:(skill|agent|mcp|api|diretriz|vault|asset|jailbreak|plugin):[a-z0-9]+(-[a-z0-9]+)*$'));
create index security_behavior_native_recent_idx on public.security_behavior_events(catalog_resource_key,token_digest,created_at desc)
where catalog_resource_key is not null;

create function public.read_catalog_hype(p_kinds text[],p_offset integer,p_limit integer)
returns table(resource_key text,resource_kind text,hypes integer,entry jsonb)
language sql stable security invoker set search_path=''
as $$
 with native as (
  select c.resource_key,split_part(c.resource_key,':',2) as resource_kind,count(*)::integer as hypes,null::uuid as submission_id
  from public.catalog_public_hypes c
  where split_part(c.resource_key,':',2)=any(p_kinds)
  group by c.resource_key
 ), submitted as (
  select 'community:'||s.id as resource_key,s.kind as resource_kind,count(*)::integer as hypes,s.id as submission_id
  from public.community_reactions r
  join public.community_submissions s on s.id=r.submission_id
  where r.kind='hype' and s.kind=any(p_kinds) and s.status='approved' and s.availability='available'
  group by s.id,s.kind
 ), ranked as (
  select source.*,row_number() over(partition by source.resource_kind order by source.hypes desc,source.resource_key collate "C") as position
  from (select * from native union all select * from submitted) source
 ), shortlist as (
  select * from ranked
  where position > greatest(0,p_offset)
    and position <= greatest(0,p_offset)+least(24,greatest(1,p_limit))
 )
 select rank.resource_key,rank.resource_kind,rank.hypes,
   case when s.id is null then null else jsonb_build_object(
    'id',s.id,'title',s.title,'description',s.description,'category',s.category,
    'tags',s.tags,'source_url',s.source_url,'audit_status',s.audit_status,
    'review_count',coalesce(m.review_count,0),'efficacy',coalesce(m.efficacy,0),
    'positive_reviews',coalesce(m.positive_reviews,0),'negative_reviews',coalesce(m.negative_reviews,0),
    'author',case when p.id is null then null else jsonb_build_object(
      'display_name',p.display_name,'username',p.username,'avatar_url',p.avatar_url) end
   ) end as entry
 from shortlist rank
 left join public.community_submissions s on s.id=rank.submission_id
 left join public.community_metrics m on m.submission_id=rank.submission_id
 left join public.profiles p on p.id=s.owner_id
 order by rank.resource_kind,rank.position
$$;
revoke execute on function public.read_catalog_hype(text[],integer,integer) from public, anon, authenticated;
grant execute on function public.read_catalog_hype(text[],integer,integer) to service_role;

