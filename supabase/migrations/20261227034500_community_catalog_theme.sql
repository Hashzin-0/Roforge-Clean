-- The theme is a shelf ID; the publisher's legacy category remains separate.
-- NULL denotes legacy content pending the deterministic one-time backfill.
alter table public.community_submissions add column if not exists catalog_theme text;
alter table public.community_submissions add constraint community_catalog_theme_supported check (
  catalog_theme is null or (
    case when kind = 'asset' then catalog_theme in (
      'voxel-pixel','low-poly','r6','r15','vfx','icons','banners','ui','ux','sfx','music',
      'animations','materials','maps','shaders','3d','2d','roblox','other'
    ) else catalog_theme in (
      'design','ui-ux','r6','r15','animation','3d','vfx','audio','scripting','performance','other'
    ) end
  )
);
create index if not exists community_approved_catalog_theme_idx
  on public.community_submissions(kind,catalog_theme,published_at desc,id)
  where status='approved' and catalog_theme is not null;

