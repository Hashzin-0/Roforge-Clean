-- Read the public Plugins card projection, not the generic API's ranked sample.
-- Apply this migration before releasing the catalog UI. Tab counts are exact;
-- only one bounded page joins author and metric data.
create index if not exists community_plugin_shelf_recent_idx
 on public.community_submissions(published_at desc nulls last,id desc)
 where kind='plugin' and status='approved';

create function public.roforge_public_plugin_shelf(
 p_query text,p_offset integer,p_limit integer,p_order text
) returns table(total bigint,items jsonb)
language sql stable security invoker set search_path='' as $$
 with opts as (
  select lower(left(trim(coalesce(p_query,'')),80)) as search,
   least(12,greatest(1,coalesce(p_limit,12))) as lim,
   least(100000,greatest(0,coalesce(p_offset,0))) as off,
   case when p_order in ('az','za') then p_order else 'recent' end as ordering
 ), matches as not materialized (
  select e.id,e.owner_id,e.title,e.description,e.category,e.source_url,e.tags,e.audit_status,
   e.availability,e.published_at,
   case when o.ordering='az' then lower(e.title) end as az_title,
   case when o.ordering='za' then lower(e.title) end as za_title,
   case when o.ordering='recent' then e.published_at end as recency
  from public.community_submissions e cross join opts o
  where e.kind='plugin' and e.status='approved'
   and (o.search='' or strpos(lower(concat_ws(' ',e.title,e.description)),o.search)>0)
 ), page as (
  select s.* from matches s
  order by s.az_title asc,s.za_title desc,s.recency desc nulls last,s.id desc
  limit (select lim from opts) offset (select off from opts)
 )
 select (select count(*) from matches),coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
   'id',s.id,'title',s.title,'description',s.description,'category',s.category,
   'source_url',s.source_url,'tags',s.tags,'audit_status',s.audit_status,'availability',s.availability,
   'author',case when u.username is not null then jsonb_build_object(
      'username',u.username,'display_name',u.display_name,'avatar_url',u.avatar_url) end,
   'metrics',case when m.submission_id is not null then jsonb_build_object(
     'hypes',m.hypes,'positive_reviews',m.positive_reviews,'negative_reviews',m.negative_reviews,
     'review_count',m.review_count,'efficacy',m.efficacy) end
 )) order by s.az_title asc,s.za_title desc,s.recency desc nulls last,s.id desc),'[]'::jsonb)
 from page s
 left join public.profiles u on u.id=s.owner_id
 left join public.community_metrics m on m.submission_id=s.id
$$;
revoke all on function public.roforge_public_plugin_shelf(text,integer,integer,text) from public,anon,authenticated;
grant execute on function public.roforge_public_plugin_shelf(text,integer,integer,text) to service_role;
