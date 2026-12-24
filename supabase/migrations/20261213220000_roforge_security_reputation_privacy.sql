-- Security Center, reputation, privacy and usage. No privileged functions exposed to anon/authenticated.
create table public.security_account_state(
 user_id uuid primary key references auth.users(id) on delete cascade,
 warnings integer not null default 0 check(warnings between 0 and 100),
 banned_until timestamptz,
 permanently_banned boolean not null default false,
 frozen_case_id uuid,
 frozen_since timestamptz,
 updated_at timestamptz not null default now()
);
create table public.security_cases(
 id uuid primary key default gen_random_uuid(),
 submission_id uuid references public.community_submissions(id) on delete set null,
 accused_id uuid references auth.users(id) on delete set null,
 reason text not null check(length(reason) between 8 and 2000),
 status text not null default 'pending' check(status in ('pending','approved','malicious','dismissed')),
 created_at timestamptz not null default now(),
 resolved_at timestamptz,
 resolved_by uuid references auth.users(id) on delete set null,
 previous_status text,
 resolution_notes text check(length(resolution_notes)<=4000)
);
create index security_cases_open on public.security_cases(status,created_at desc);
create table public.security_penalties(
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete set null,
 case_id uuid references public.security_cases(id) on delete set null,
 kind text not null check(kind in ('malicious_upload','fraudulent_report','vote_fraud','other')),
 warning_number integer not null default 0,
 status text not null check(status in ('active','revoked','expired')),
 reason text not null check(length(reason) between 5 and 2000),
 starts_at timestamptz not null default now(),
 ends_at timestamptz,
 created_at timestamptz not null default now()
);
create index security_penalties_user on public.security_penalties(user_id,created_at desc);
create table public.security_appeals(
 id uuid primary key default gen_random_uuid(),
 author_id uuid references auth.users(id) on delete set null,
 case_id uuid references public.security_cases(id) on delete set null,
 penalty_id uuid references public.security_penalties(id) on delete set null,
 explanation text not null check(length(explanation) between 15 and 4000),
 status text not null default 'pending' check(status in ('pending','accepted','rejected')),
 response text check(response is null or length(response)<=3000),
 reviewed_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 check(case_id is not null or penalty_id is not null)
);
create index security_appeals_pending on public.security_appeals(status,created_at);
create table public.security_behavior_events(
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 resource_id uuid references public.community_submissions(id) on delete cascade,
 event_type text not null check(event_type in ('star','hype','review','report','upload','upload_blocked')),
 token_digest text not null check(token_digest ~ '^[a-f0-9]{64}$'),
 suspicious boolean not null default false,
 created_at timestamptz not null default now()
);
create index security_behavior_recent on public.security_behavior_events(resource_id,created_at desc);
create table public.user_privacy_choices(
 user_id uuid primary key references auth.users(id) on delete cascade,
 analytics boolean not null default false,
 personalization boolean not null default false,
 essential boolean not null default true check(essential),
 policy_version text not null default '2026-12-13',
 terms_version text,
 consented_at timestamptz,
 updated_at timestamptz not null default now()
);
create table public.security_usage_sessions(
 id uuid primary key default gen_random_uuid(),
 resource_key text not null check(length(resource_key) between 12 and 180),
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('human','llm')),
 last_seen timestamptz not null default now(),
 started_at timestamptz not null default now(),
 unique(resource_key,user_id,kind)
);
create index security_usage_active on public.security_usage_sessions(resource_key,last_seen desc);
create table public.security_usage_totals(
 resource_key text primary key check(length(resource_key) between 12 and 180),
 unique_users bigint not null default 0,
 updated_at timestamptz not null default now()
);
create table public.security_usage_unique(
 resource_key text not null,
 user_id uuid not null references auth.users(id) on delete cascade,
 primary key(resource_key,user_id)
);
create table public.privacy_erasure_receipts(
 id uuid primary key default gen_random_uuid(),
 completed_at timestamptz not null default now(),
 scope text not null default 'account_and_personal_data'
);
-- Security-relevant tables are only written by validated server endpoints.
do $$ declare t text; begin
 foreach t in array array['security_account_state','security_cases','security_penalties','security_appeals','security_behavior_events','user_privacy_choices','security_usage_sessions','security_usage_totals','security_usage_unique','privacy_erasure_receipts']
 loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
 end loop;
end $$;
create policy security_own_state on public.security_account_state for select to authenticated using(user_id=(select auth.uid()));
create policy security_own_penalties on public.security_penalties for select to authenticated using(user_id=(select auth.uid()));
create policy security_own_appeals on public.security_appeals for select to authenticated using(author_id=(select auth.uid()));
create policy privacy_own_choices on public.user_privacy_choices for select to authenticated using(user_id=(select auth.uid()));
grant select on public.security_account_state,public.security_penalties,public.security_appeals,public.user_privacy_choices to authenticated;
-- Atomic report threshold: unique eligible reporters; independent age gate defeats rapid throwaway accounts.
create or replace function private.security_report_guard() returns trigger language plpgsql set search_path='' as $$
declare owner_uuid uuid; verified integer; active_case uuid; prior_status text;
begin
 select owner_id,status into owner_uuid,prior_status from public.community_submissions where id=new.submission_id for update;
 if owner_uuid is null or new.user_id=owner_uuid then raise exception 'SELF_REPORT_FORBIDDEN'; end if;
 if prior_status<>'approved' then raise exception 'RESOURCE_NOT_REPORTABLE'; end if;
 return new;
end $$;
create trigger security_report_guard before insert on public.community_reports
 for each row execute function private.security_report_guard();
create or replace function private.security_report_threshold() returns trigger language plpgsql set search_path='' as $$
declare owner_uuid uuid; state_now text; valid_count integer; id_case uuid;
begin
 select owner_id,status into owner_uuid,state_now from public.community_submissions where id=new.submission_id for update;
 if state_now<>'approved' or owner_uuid is null then return new; end if;
 select count(distinct r.user_id) into valid_count from public.community_reports r
 join auth.users u on u.id=r.user_id
 where r.submission_id=new.submission_id and u.created_at <= now()-interval '10 minutes'
 and r.user_id<>owner_uuid;
 if valid_count < 11 then return new; end if;
 if exists(select 1 from public.security_cases where submission_id=new.submission_id and status='pending') then return new; end if;
 insert into public.security_cases(submission_id,accused_id,reason,previous_status)
 values(new.submission_id,owner_uuid,'11 ou mais denúncias independentes elegíveis: revisão preventiva',state_now) returning id into id_case;
 update public.community_submissions set status='review' where id=new.submission_id;
 insert into public.security_account_state(user_id,frozen_case_id,frozen_since)
 values(owner_uuid,id_case,now())
 on conflict(user_id) do update set frozen_case_id=id_case,frozen_since=now(),updated_at=now();
 return new;
end $$;
create trigger security_report_threshold after insert on public.community_reports
 for each row execute function private.security_report_threshold();
-- Server only, callable via PostgREST service role: no client can grant sanctions.
create or replace function public.security_confirm_malicious(p_user uuid,p_case uuid,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare n integer; until_date timestamptz; permanent boolean; saved_id uuid;
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN'; end if;
 if not exists(select 1 from auth.users where id=p_user) then raise exception 'USER_NOT_FOUND'; end if;
 insert into public.security_account_state(user_id,warnings) values(p_user,0) on conflict do nothing;
 select warnings into n from public.security_account_state where user_id=p_user for update;
 n:=n+1; permanent:=n>=4;
 until_date:=case when permanent then null when n>=3 then now()+interval '30 days' else now()+interval '6 hours' end;
 update public.security_account_state set warnings=n,banned_until=until_date,permanently_banned=permanent,
 updated_at=now() where user_id=p_user;
 insert into public.security_penalties(user_id,case_id,kind,warning_number,status,reason,ends_at)
 values(p_user,p_case,'malicious_upload',n,'active',p_reason,until_date) returning id into saved_id;
 return jsonb_build_object('warning',n,'permanent',permanent,'banned_until',until_date,'penalty_id',saved_id);
end $$;
revoke all on function public.security_confirm_malicious(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.security_confirm_malicious(uuid,uuid,text) to service_role;
-- No automatic bans based exclusively on a heuristic: require documented security review.
