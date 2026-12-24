-- Preserve the trusted antivirus decision for showcase moderation.
alter table public.community_showcases
 add column audit_status text not null default 'pending' check(audit_status in ('pending','clean','blocked'));
-- Unlisted collections must not be enumerable via direct Data API.
drop policy community_collections_read on public.community_collections;
create policy community_collections_read on public.community_collections for select to anon,authenticated
 using(visibility='public' or owner_id=(select auth.uid()));
drop policy community_collection_items_read on public.community_collection_items;
create policy community_collection_items_read on public.community_collection_items for select to anon,authenticated
 using(exists(select 1 from public.community_collections c where c.id=collection_id
  and (c.visibility='public' or c.owner_id=(select auth.uid()))));
