-- Comment images stay private. The service signs reads only after applying the
-- conversation's existing approval/management rules; no anon storage policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('roforge-catalog-comments','roforge-catalog-comments',false,1500000,array['image/webp'])
on conflict (id) do update set public=false,file_size_limit=1500000,allowed_mime_types=array['image/webp'];

alter table public.catalog_interactions
  add column image_path text,
  drop constraint if exists catalog_interactions_body_check;

alter table public.catalog_interactions
  add constraint catalog_interactions_body_check check (
    char_length(btrim(body)) between 2 and 3000 or (btrim(body) = '' and image_path is not null)
  ),
  add constraint catalog_interactions_image_check check (
    image_path is null or (kind='comment' and image_path = id::text || '.webp')
  );
