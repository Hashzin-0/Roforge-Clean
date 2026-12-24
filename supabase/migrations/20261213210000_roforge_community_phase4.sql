-- Roforge community phase 4: cross-catalog relationships, collections, roadmaps, FAQ and showcase.
-- Resource keys are validated by the application: community:<uuid> or catalog:<kind>:<slug>.
-- Only the trusted application service role may mutate records; direct clients receive read-only grants with RLS.

create table public.community_relations(
 id uuid primary key default gen_random_uuid(),
 source_key text not null check(length(source_key) between 12 and 180),
 target_key text not null check(length(target_key) between 12 and 180),
 relation text not null check(relation in ('requires','optional','development','incompatible','works_with','similar')),
 version_constraint text not null default '' check(length(version_constraint)<=80),
 notes text not null default '' check(length(notes)<=800),
 submitted_by uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 unique(source_key,target_key,relation),
 check(source_key<>target_key)
);
create index community_relations_source on public.community_relations(source_key,status,relation);
create index community_relations_target on public.community_relations(target_key,status);
create index community_relations_submitter on public.community_relations(submitted_by,status);

create table public.community_collections(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=100),
 title text not null check(length(btrim(title)) between 3 and 120),
 description text not null default '' check(length(description)<=2000),
 visibility text not null default 'private' check(visibility in ('public','unlisted','private')),
 cover_url text check(cover_url is null or (cover_url ~ '^https://' and length(cover_url)<=2048)),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,slug)
);
create index community_collections_visibility on public.community_collections(visibility,updated_at desc);
create index community_collections_owner on public.community_collections(owner_id,updated_at desc);

create table public.community_collection_items(
 id uuid primary key default gen_random_uuid(),
 collection_id uuid not null references public.community_collections(id) on delete cascade,
 resource_key text not null check(length(resource_key) between 12 and 180),
 position int not null default 0 check(position between 0 and 10000),
 notes text not null default '' check(length(notes)<=500),
 added_at timestamptz not null default now(),
 unique(collection_id,resource_key)
);
create index community_collection_items_order on public.community_collection_items(collection_id,position,added_at);

create table public.community_collection_follows(
 collection_id uuid not null references public.community_collections(id) on delete cascade,
 follower_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(collection_id,follower_id)
);
create index community_collection_follows_user on public.community_collection_follows(follower_id);

create table public.community_roadmap_items(
 id uuid primary key default gen_random_uuid(),
 resource_key text not null check(length(resource_key) between 12 and 180),
 author_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(btrim(title)) between 3 and 160),
 description text not null default '' check(length(description)<=3000),
 status text not null default 'planned' check(status in ('planned','in_progress','completed','canceled')),
 target_version text not null default '' check(length(target_version)<=60),
 progress int not null default 0 check(progress between 0 and 100),
 position int not null default 0 check(position between 0 and 10000),
 request_thread_id uuid references public.community_threads(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index community_roadmap_resource on public.community_roadmap_items(resource_key,status,position);
create index community_roadmap_request on public.community_roadmap_items(request_thread_id);

create table public.community_faq_items(
 id uuid primary key default gen_random_uuid(),
 resource_key text not null check(length(resource_key) between 12 and 180),
 author_id uuid not null references auth.users(id) on delete cascade,
 question text not null check(length(btrim(question)) between 5 and 250),
 answer text not null check(length(btrim(answer)) between 5 and 5000),
 position int not null default 0 check(position between 0 and 10000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(resource_key,question)
);
create index community_faq_resource on public.community_faq_items(resource_key,position);

create table public.community_showcases(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 primary_resource_key text not null check(length(primary_resource_key) between 12 and 180),
 title text not null check(length(btrim(title)) between 4 and 140),
 description text not null check(length(btrim(description)) between 15 and 4000),
 demo_url text check(demo_url is null or (demo_url ~ '^https://' and length(demo_url)<=2048)),
 media_manifest jsonb not null default '[]'::jsonb check(jsonb_typeof(media_manifest)='array' and octet_length(media_manifest::text)<=8000),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index community_showcases_public on public.community_showcases(status,created_at desc);
create index community_showcases_primary on public.community_showcases(primary_resource_key,status);
create index community_showcases_owner on public.community_showcases(owner_id,created_at desc);

create table public.community_showcase_resources(
 showcase_id uuid not null references public.community_showcases(id) on delete cascade,
 resource_key text not null check(length(resource_key) between 12 and 180),
 primary key(showcase_id,resource_key)
);
create index community_showcase_resources_resource on public.community_showcase_resources(resource_key);

-- Keep direct Data API writes disabled. Application verifies JWT, source ownership and links.
alter table public.community_relations enable row level security;
alter table public.community_collections enable row level security;
alter table public.community_collection_items enable row level security;
alter table public.community_collection_follows enable row level security;
alter table public.community_roadmap_items enable row level security;
alter table public.community_faq_items enable row level security;
alter table public.community_showcases enable row level security;
alter table public.community_showcase_resources enable row level security;
revoke all on public.community_relations,public.community_collections,public.community_collection_items,
 public.community_collection_follows,public.community_roadmap_items,public.community_faq_items,
 public.community_showcases,public.community_showcase_resources from anon,authenticated;
grant select on public.community_relations,public.community_collections,public.community_collection_items,
 public.community_collection_follows,public.community_roadmap_items,public.community_faq_items,
 public.community_showcases,public.community_showcase_resources to anon,authenticated;

create policy community_relations_read on public.community_relations for select to anon,authenticated
 using(status='approved' or submitted_by=(select auth.uid()));
create policy community_collections_read on public.community_collections for select to anon,authenticated
 using(visibility in ('public','unlisted') or owner_id=(select auth.uid()));
create policy community_collection_items_read on public.community_collection_items for select to anon,authenticated
 using(exists(select 1 from public.community_collections c where c.id=collection_id
  and (c.visibility in ('public','unlisted') or c.owner_id=(select auth.uid()))));
create policy community_collection_follows_read on public.community_collection_follows for select to authenticated
 using(follower_id=(select auth.uid()));
create policy community_roadmap_read on public.community_roadmap_items for select to anon,authenticated
 using(true);
create policy community_faq_read on public.community_faq_items for select to anon,authenticated
 using(true);
create policy community_showcases_read on public.community_showcases for select to anon,authenticated
 using(status='approved' or owner_id=(select auth.uid()));
create policy community_showcase_resources_read on public.community_showcase_resources for select to anon,authenticated
 using(exists(select 1 from public.community_showcases s where s.id=showcase_id and (s.status='approved' or s.owner_id=(select auth.uid()))));

create trigger community_collections_touch before update on public.community_collections
 for each row execute function private.touch_updated_at();
create trigger community_roadmap_touch before update on public.community_roadmap_items
 for each row execute function private.touch_updated_at();
create trigger community_faq_touch before update on public.community_faq_items
 for each row execute function private.touch_updated_at();
create trigger community_showcases_touch before update on public.community_showcases
 for each row execute function private.touch_updated_at();
