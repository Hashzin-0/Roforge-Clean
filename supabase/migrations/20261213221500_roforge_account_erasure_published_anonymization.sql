-- Published resources may remain available with anonymous attribution after account deletion;
-- account holder can instead choose explicit removal. No personal Auth identity survives.
alter table public.community_submissions add column storage_owner_id uuid;
update public.community_submissions set storage_owner_id=owner_id where storage_owner_id is null;
create or replace function private.community_storage_identity() returns trigger language plpgsql set search_path='' as $$
begin if new.storage_owner_id is null then new.storage_owner_id:=new.owner_id; end if; return new; end $$;
create trigger community_storage_identity before insert on public.community_submissions for each row execute function private.community_storage_identity();
alter table public.community_submissions drop constraint community_submissions_owner_id_fkey;
alter table public.community_submissions alter column owner_id drop not null;
alter table public.community_submissions add constraint community_submissions_owner_id_fkey
 foreign key(owner_id) references auth.users(id) on delete set null;

alter table public.community_versions drop constraint community_versions_owner_id_fkey;
alter table public.community_versions alter column owner_id drop not null;
alter table public.community_versions add constraint community_versions_owner_id_fkey
 foreign key(owner_id) references auth.users(id) on delete set null;

-- Preserve publicly authored text anonymously; other private account-owned records cascade.
alter table public.community_comments drop constraint community_comments_user_id_fkey;
alter table public.community_comments alter column user_id drop not null;
alter table public.community_comments add constraint community_comments_user_id_fkey
 foreign key(user_id) references auth.users(id) on delete set null;
alter table public.community_threads drop constraint community_threads_author_id_fkey;
alter table public.community_threads alter column author_id drop not null;
alter table public.community_threads add constraint community_threads_author_id_fkey
 foreign key(author_id) references auth.users(id) on delete set null;
alter table public.community_thread_replies drop constraint community_thread_replies_author_id_fkey;
alter table public.community_thread_replies alter column author_id drop not null;
alter table public.community_thread_replies add constraint community_thread_replies_author_id_fkey
 foreign key(author_id) references auth.users(id) on delete set null;
alter table public.community_faq_items drop constraint community_faq_items_author_id_fkey;
alter table public.community_faq_items alter column author_id drop not null;
alter table public.community_faq_items add constraint community_faq_items_author_id_fkey
 foreign key(author_id) references auth.users(id) on delete set null;
alter table public.community_roadmap_items drop constraint community_roadmap_items_author_id_fkey;
alter table public.community_roadmap_items alter column author_id drop not null;
alter table public.community_roadmap_items add constraint community_roadmap_items_author_id_fkey
 foreign key(author_id) references auth.users(id) on delete set null;
alter table public.community_showcases drop constraint community_showcases_owner_id_fkey;
alter table public.community_showcases alter column owner_id drop not null;
alter table public.community_showcases add constraint community_showcases_owner_id_fkey
 foreign key(owner_id) references auth.users(id) on delete set null;
alter table public.community_collections drop constraint community_collections_owner_id_fkey;
alter table public.community_collections alter column owner_id drop not null;
alter table public.community_collections add constraint community_collections_owner_id_fkey
 foreign key(owner_id) references auth.users(id) on delete set null;
alter table public.community_relations drop constraint community_relations_submitted_by_fkey;
alter table public.community_relations alter column submitted_by drop not null;
alter table public.community_relations add constraint community_relations_submitted_by_fkey
 foreign key(submitted_by) references auth.users(id) on delete set null;
-- Reports are not kept identifiable after user deletion.
alter table public.community_reports drop constraint community_reports_user_id_fkey;
alter table public.community_reports alter column user_id drop not null;
alter table public.community_reports add constraint community_reports_user_id_fkey
 foreign key(user_id) references auth.users(id) on delete set null;
-- Pending appeals and penalty records do not retain the deleted person's written testimony.
create table public.privacy_deletion_challenges(
 user_id uuid primary key references auth.users(id) on delete cascade,
 token_digest text not null check(token_digest ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz not null,
 created_at timestamptz not null default now()
);
alter table public.privacy_deletion_challenges enable row level security;
revoke all on public.privacy_deletion_challenges from anon,authenticated;
-- Frozen submissions are excluded from the catalog and all public downloads by status.
-- Future uploads will use storage_owner_id before unlinking Auth ownership.
