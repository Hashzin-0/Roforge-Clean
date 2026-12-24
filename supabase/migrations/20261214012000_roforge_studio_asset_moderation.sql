-- Moderação de assets antes de vincular IDs em elementos do Studio.
alter table public.studio_asset_uploads drop constraint if exists studio_asset_uploads_status_check;
alter table public.studio_asset_uploads add constraint studio_asset_uploads_status_check
check(status in ('uploading','processing','moderating','completed','failed'));
