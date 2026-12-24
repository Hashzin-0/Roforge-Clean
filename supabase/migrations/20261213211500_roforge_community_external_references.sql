-- External third-party libraries and prerequisites can be referenced without adding unsafe packages to the catalog.
alter table public.community_relations
 add column target_label text not null default '' check(length(target_label)<=140),
 add column target_url text check(target_url is null or (target_url ~ '^https://' and length(target_url)<=2048));
create index community_relations_status_created on public.community_relations(status,created_at desc);
