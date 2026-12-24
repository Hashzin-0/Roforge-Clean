-- Counts accepted download requests by UTC day without visitor identifiers.
create table if not exists public.catalog_asset_download_daily (
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 200),
  day date not null default (now() at time zone 'utc')::date,
  downloads bigint not null default 0 check (downloads >= 0),
  primary key (slug, day)
);
alter table public.catalog_asset_download_daily enable row level security;
revoke all on public.catalog_asset_download_daily from anon, authenticated;
grant select, insert, update on public.catalog_asset_download_daily to service_role;
create or replace function public.record_catalog_asset_download(p_slug text)
returns void language sql security invoker set search_path = public as $$
  insert into public.catalog_asset_download_daily(slug, day, downloads)
  values (p_slug, (now() at time zone 'utc')::date, 1)
  on conflict (slug, day) do update set downloads = catalog_asset_download_daily.downloads + 1;
$$;
create or replace function public.catalog_asset_download_counts(p_slug text)
returns table(today bigint, total bigint) language sql stable security invoker set search_path = public as $$
  select coalesce(sum(downloads) filter (where day = (now() at time zone 'utc')::date), 0)::bigint,
         coalesce(sum(downloads), 0)::bigint
  from public.catalog_asset_download_daily where slug = p_slug;
$$;
revoke all on function public.record_catalog_asset_download(text) from public, anon, authenticated;
revoke all on function public.catalog_asset_download_counts(text) from public, anon, authenticated;
grant execute on function public.record_catalog_asset_download(text) to service_role;
grant execute on function public.catalog_asset_download_counts(text) to service_role;
