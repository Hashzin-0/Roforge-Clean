insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('roforge-profile-images','roforge-profile-images',true,3145728,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
-- Writes use the authenticated server endpoint. No client write policies.
