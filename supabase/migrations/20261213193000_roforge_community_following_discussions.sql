-- Community discussions, request workflow, author follows, watches, verified releases and inbox.
alter table public.community_submissions
 add column if not exists support_status text not null default 'unspecified'
 check (support_status in ('active','limited','paused','discontinued','one_off','unspecified'));
alter table public.community_submissions
 add column if not exists current_storage_prefix text not null default 'package'
 check (length(current_storage_prefix) between 2 and 160);
alter table public.community_comments
 add column if not exists sentiment text not null default 'neutral'
 check (sentiment in ('positive','negative','neutral'));

create table if not exists public.community_threads(
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('discussion','request')),
 title text not null check(char_length(btrim(title)) between 5 and 160),
 body text not null check(char_length(btrim(body)) between 10 and 5000),
 status text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint community_thread_status_by_kind check(
   (kind='discussion' and status in ('open','closed'))
   or (kind='request' and status in ('unseen','seen','analyzing','in_progress','completed','rejected','duplicate'))
 )
);
create index if not exists community_threads_filter on public.community_threads(submission_id,kind,status,created_at desc);
create index if not exists community_threads_author on public.community_threads(author_id);
create trigger community_threads_touch before update on public.community_threads
for each row execute function private.touch_updated_at();

create table if not exists public.community_thread_replies(
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.community_threads(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 2 and 3000),
 created_at timestamptz not null default now()
);
create index if not exists community_thread_replies_thread on public.community_thread_replies(thread_id,created_at);
create index if not exists community_thread_replies_author on public.community_thread_replies(author_id);

create table if not exists public.community_request_votes(
 thread_id uuid not null references public.community_threads(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(thread_id,user_id)
);
create index if not exists community_request_votes_user on public.community_request_votes(user_id);

create table if not exists public.community_author_follows(
 follower_id uuid not null references auth.users(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 categories text[] not null default '{}'::text[] check(cardinality(categories)<=9),
 created_at timestamptz not null default now(),
 constraint community_author_cannot_follow_self check(follower_id<>author_id),
 primary key(follower_id,author_id)
);
create index if not exists community_author_follows_author on public.community_author_follows(author_id);

create table if not exists public.community_submission_watches(
 watcher_id uuid not null references auth.users(id) on delete cascade,
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 on_release boolean not null default true,
 on_security boolean not null default true,
 on_support boolean not null default true,
 on_discussion boolean not null default false,
 on_request boolean not null default false,
 created_at timestamptz not null default now(),
 primary key(watcher_id,submission_id)
);
create index if not exists community_submission_watches_submission on public.community_submission_watches(submission_id);

create table if not exists public.community_notifications(
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references auth.users(id) on delete cascade,
 submission_id uuid references public.community_submissions(id) on delete cascade,
 kind text not null check(kind in ('new_publication','new_release','support_changed','request_status','thread_reply','discussion_created','request_created','security')),
 title text not null check(char_length(title) between 1 and 160),
 body text not null default '' check(char_length(body)<=400),
 event_key text not null check(char_length(event_key)<=220),
 read_at timestamptz,
 created_at timestamptz not null default now(),
 unique(recipient_id,event_key)
);
create index if not exists community_notifications_inbox on public.community_notifications(recipient_id,read_at,created_at desc);
create index if not exists community_notifications_submission on public.community_notifications(submission_id);

create table if not exists public.community_versions(
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.community_submissions(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 version text not null check(char_length(version) between 1 and 40),
 changelog text not null default '' check(char_length(changelog)<=4000),
 status text not null default 'review' check(status in ('approved','review','blocked')),
 audit_status text not null,
 audit_summary jsonb not null default '{}'::jsonb check(octet_length(audit_summary::text)<=131072),
 file_manifest jsonb not null check(jsonb_typeof(file_manifest)='array' and octet_length(file_manifest::text)<=65536),
 content_sha256 text not null check(content_sha256 ~ '^[a-f0-9]{64}$'),
 storage_prefix text not null check(char_length(storage_prefix) between 2 and 160),
 created_at timestamptz not null default now(),
 published_at timestamptz,
 unique(submission_id,version)
);
create index if not exists community_versions_submission on public.community_versions(submission_id,created_at desc);
create index if not exists community_versions_owner on public.community_versions(owner_id);

insert into public.community_versions(submission_id,owner_id,version,changelog,status,audit_status,audit_summary,file_manifest,content_sha256,storage_prefix,created_at,published_at)
select id,owner_id,version,'Versão inicial',
 case when status='approved' then 'approved' when status='blocked' then 'blocked' else 'review' end,
 audit_status,audit_summary,file_manifest,content_sha256,'package',created_at,published_at
from public.community_submissions
on conflict(submission_id,version) do nothing;

do $$ declare item text; begin
 foreach item in array array[
 'community_threads','community_thread_replies','community_request_votes','community_author_follows',
 'community_submission_watches','community_notifications','community_versions'
 ] loop
  execute format('alter table public.%I enable row level security',item);
  execute format('revoke all on public.%I from anon,authenticated',item);
  execute format('grant select on public.%I to anon,authenticated',item);
 end loop;
end $$;
create policy community_threads_public on public.community_threads for select to anon,authenticated
 using(exists(select 1 from public.community_submissions e where e.id=submission_id and e.status='approved'));
create policy community_thread_replies_public on public.community_thread_replies for select to anon,authenticated
 using(exists(select 1 from public.community_threads t join public.community_submissions e on e.id=t.submission_id
 where t.id=thread_id and e.status='approved'));
create policy community_request_votes_public on public.community_request_votes for select to anon,authenticated
 using(exists(select 1 from public.community_threads t join public.community_submissions e on e.id=t.submission_id
 where t.id=thread_id and e.status='approved'));
create policy community_author_follows_private on public.community_author_follows for select to authenticated
 using((select auth.uid())=follower_id);
create policy community_submission_watches_private on public.community_submission_watches for select to authenticated
 using((select auth.uid())=watcher_id);
create policy community_notifications_private on public.community_notifications for select to authenticated
 using((select auth.uid())=recipient_id);
create policy community_versions_visible on public.community_versions for select to anon,authenticated
 using((status='approved' and exists(select 1 from public.community_submissions e where e.id=submission_id and e.status='approved'))
       or (select auth.uid())=owner_id);

create or replace view public.community_metrics with (security_invoker=true) as
select e.id as submission_id,
 (select count(*) from public.community_reactions r where r.submission_id=e.id and r.kind='star')::int as stars,
 (select count(*) from public.community_reactions r where r.submission_id=e.id and r.kind='hype')::int as hypes,
 (select count(*) from public.community_reviews v where v.submission_id=e.id and v.status='verified')::int as review_count,
 coalesce((select round(avg(v.score)) from public.community_reviews v where v.submission_id=e.id and v.status='verified'),0)::int as efficacy,
 (select count(*) from public.community_reviews v where v.submission_id=e.id and v.status='verified' and v.score>=80)::int as positive_reviews,
 (select count(*) from public.community_reviews v where v.submission_id=e.id and v.status='verified' and v.score<=25)::int as negative_reviews
from public.community_submissions e where e.status='approved';
grant select on public.community_metrics to anon,authenticated;

-- Trigger-based in-app delivery is atomic with publication/release transitions.
create or replace function private.community_notify_publication()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if new.status='approved' and (tg_op='INSERT' or old.status<>'approved') then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  select f.follower_id,new.id,'new_publication','Nova publicação: '||left(new.title,125),
    'Novo conteúdo em '||new.kind,new.id::text||':published'
  from public.community_author_follows f
  where f.author_id=new.owner_id and (cardinality(f.categories)=0 or new.kind=any(f.categories))
  on conflict(recipient_id,event_key) do nothing;
 elsif tg_op='UPDATE' and new.status='approved' and old.status='approved' and new.version<>old.version then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  select w.watcher_id,new.id,'new_release','Atualização: '||left(new.title,130),
    'Versão '||new.version,new.id::text||':version:'||new.version
  from public.community_submission_watches w where w.submission_id=new.id and w.on_release
    and w.watcher_id<>new.owner_id
  on conflict(recipient_id,event_key) do nothing;
 end if;
 if tg_op='UPDATE' and new.status='approved' and new.support_status<>old.support_status then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  select w.watcher_id,new.id,'support_changed','Suporte alterado: '||left(new.title,120),
   new.support_status,new.id::text||':support:'||new.updated_at::text
  from public.community_submission_watches w where w.submission_id=new.id and w.on_support
    and w.watcher_id<>new.owner_id
  on conflict(recipient_id,event_key) do nothing;
 end if;
 return new;
end $$;
revoke all on function private.community_notify_publication() from public,anon,authenticated;
create trigger community_notify_publish after insert or update of status,version,support_status on public.community_submissions
for each row execute function private.community_notify_publication();

create or replace function private.community_notify_thread()
returns trigger language plpgsql security definer set search_path = '' as $$
declare item record;
begin
 select e.id,e.owner_id,e.title,e.status into item
 from public.community_submissions e where e.id=new.submission_id;
 if tg_op='INSERT' and item.status='approved' then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  select w.watcher_id,new.submission_id,
   case when new.kind='request' then 'request_created' else 'discussion_created' end,
   left(new.title,160),'Nova interação em '||left(item.title,150),new.id::text||':created'
  from public.community_submission_watches w where w.submission_id=new.submission_id
   and w.watcher_id<>new.author_id and
    ((new.kind='request' and w.on_request) or (new.kind='discussion' and w.on_discussion))
  on conflict(recipient_id,event_key) do nothing;
 elsif tg_op='UPDATE' and new.kind='request' and new.status<>old.status then
  if new.author_id<>item.owner_id then
   insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
   values(new.author_id,new.submission_id,'request_status',left(new.title,160),
      new.status,new.id::text||':status:'||new.status)
   on conflict(recipient_id,event_key) do nothing;
  end if;
 end if;
 return new;
end $$;
revoke all on function private.community_notify_thread() from public,anon,authenticated;
create trigger community_notify_thread_change after insert or update of status on public.community_threads
for each row execute function private.community_notify_thread();

create or replace function private.community_notify_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare item record;
begin
 select t.author_id,t.submission_id,e.owner_id,e.status into item
 from public.community_threads t join public.community_submissions e on e.id=t.submission_id
 where t.id=new.thread_id;
 if item.status='approved' and new.author_id<>item.author_id then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  values(item.author_id,item.submission_id,'thread_reply','Nova resposta à sua conversa',
  left(new.body,350),new.id::text||':reply')
  on conflict(recipient_id,event_key) do nothing;
 end if;
 return new;
end $$;
revoke all on function private.community_notify_reply() from public,anon,authenticated;
create trigger community_notify_thread_reply after insert on public.community_thread_replies
for each row execute function private.community_notify_reply();

-- Notifications can be delivered via authenticated server read, or Supabase Realtime with RLS.

-- Transactional promotion; clients cannot invoke this through the Data API.
create or replace function public.community_activate_version(p_version_id uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare candidate public.community_versions%rowtype;
declare previous public.community_submissions%rowtype;
begin
 select * into candidate from public.community_versions where id=p_version_id for update;
 if candidate.id is null then raise exception 'VERSION_NOT_FOUND'; end if;
 if candidate.status<>'review' or candidate.audit_status<>'no-static-indicators'
    or candidate.audit_summary->'antivirus'->>'status'<>'clean' then
   raise exception 'VERSION_AUDIT_NOT_CLEAN';
 end if;
 select * into previous from public.community_submissions where id=candidate.submission_id for update;
 if previous.id is null or previous.status<>'approved' or previous.owner_id<>candidate.owner_id
    or previous.version=candidate.version then raise exception 'VERSION_NOT_PROMOTABLE'; end if;
 update public.community_submissions set
   version=candidate.version, content_sha256=candidate.content_sha256,
   file_manifest=candidate.file_manifest,audit_status=candidate.audit_status,
   audit_summary=candidate.audit_summary,current_storage_prefix=candidate.storage_prefix,
   roforge_verified=false
 where id=candidate.submission_id;
 update public.community_versions set status='approved',published_at=now() where id=candidate.id;
 return true;
end $$;
revoke all on function public.community_activate_version(uuid) from public,anon,authenticated;
grant execute on function public.community_activate_version(uuid) to service_role;
