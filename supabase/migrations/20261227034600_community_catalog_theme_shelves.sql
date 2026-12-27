-- One bounded read for one tab; exact per-theme counts and windows are based on
-- the saved shelf ID. Legacy NULL values stay in other until the offline backfill.
create index if not exists community_available_catalog_theme_idx on public.community_submissions
 (kind,(coalesce(catalog_theme,'other')),published_at desc,id desc)
 where status='approved' and availability='available' and published_at is not null;

create or replace function public.roforge_public_community_theme_shelves(
 p_kind text,p_theme text default null,p_offset integer default 0,p_limit integer default 2,p_query text default ''
) returns table(kind text,theme text,total bigint,items jsonb)
language sql stable security invoker set search_path = '' as $$
 with opts as (
  select lower(left(trim(coalesce(p_query,'')),80)) as search,
   least(12,greatest(1,coalesce(p_limit,2))) as lim,
   case when p_theme is null then 0 else least(100000,greatest(0,coalesce(p_offset,0))) end as off
 ), eligible as not materialized (
  select e.id,e.kind,e.owner_id,e.title,e.description,e.category,e.source_url,e.tags,e.audit_status,
   e.published_at,coalesce(e.catalog_theme,'other') as theme
  from public.community_submissions e cross join opts
  where e.kind in ('skill','agent','mcp','api','diretriz','vault','asset','plugin')
   and (p_kind is null or e.kind=p_kind) and e.status='approved' and e.availability='available' and e.published_at is not null
   and (p_theme is null or coalesce(e.catalog_theme,'other')=p_theme)
   and (opts.search='' or strpos(lower(concat_ws(' ',e.title,e.description,array_to_string(e.tags,' '))),opts.search)>0)
 ), counts as (
  select e.kind,e.theme,count(*) as total from eligible e group by e.kind,e.theme
 )
 select c.kind,c.theme,c.total,coalesce(p.items,'[]'::jsonb)
 from counts c cross join opts
 left join lateral (
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
   'id',s.id,'title',s.title,'description',s.description,'category',s.category,'source_url',s.source_url,
   'tags',s.tags,'audit_status',s.audit_status,
   'author',case when u.username is not null then jsonb_build_object('username',u.username,'display_name',u.display_name,'avatar_url',u.avatar_url) end,
   'metrics',case when m.submission_id is not null then jsonb_build_object(
    'hypes',m.hypes,'positive_reviews',m.positive_reviews,'negative_reviews',m.negative_reviews,
    'review_count',m.review_count,'efficacy',m.efficacy
   ) end
  )) order by s.published_at desc,s.id desc) as items
  from (
   select e.* from eligible e where e.kind=c.kind and e.theme=c.theme
   order by e.published_at desc,e.id desc
   limit opts.lim offset opts.off
  ) s
  left join public.profiles u on u.id=s.owner_id
  left join public.community_metrics m on m.submission_id=s.id
 ) p on true
 order by c.kind,(c.theme='other'),c.theme;
$$;
revoke all on function public.roforge_public_community_theme_shelves(text,text,integer,integer,text) from public,anon,authenticated;
grant execute on function public.roforge_public_community_theme_shelves(text,text,integer,integer,text) to service_role;

