-- Publication holds are scoped to pending security cases. Confirmed bans survive account deletion.
alter table public.security_cases add column if not exists publication_hold boolean not null default false;
alter table public.security_cases add column if not exists lock_account boolean not null default false;
alter table public.security_account_state add column if not exists malware_lock_case_id uuid;
update public.security_cases c set publication_hold=true
from public.security_account_state s where c.id=s.frozen_case_id and c.status='pending';
update public.security_account_state set frozen_case_id=null,frozen_since=null where frozen_case_id is not null;

create table if not exists private.security_email_key (
 singleton boolean primary key default true check(singleton),
 secret bytea not null
);
insert into private.security_email_key(singleton,secret) values(true,extensions.gen_random_bytes(32)) on conflict do nothing;
create table if not exists private.security_blocked_emails (
 digest text primary key,
 source_user uuid not null,
 created_at timestamptz not null default now()
);
revoke all on private.security_email_key,private.security_blocked_emails from public,anon,authenticated,service_role;

create or replace function private.security_email_digest(email text) returns text
language plpgsql security definer set search_path='' as $$
declare normalized text; localpart text; domainpart text; key bytea;
begin
 normalized:=lower(trim(email));
 localpart:=split_part(normalized,'@',1); domainpart:=split_part(normalized,'@',2);
 if domainpart in ('gmail.com','googlemail.com') then
  localpart:=replace(split_part(localpart,'+',1),'.',''); domainpart:='gmail.com';
 end if;
 select secret into strict key from private.security_email_key where singleton;
 return encode(extensions.hmac(convert_to(localpart||'@'||domainpart,'UTF8'),key,'sha256'),'hex');
end $$;
revoke all on function private.security_email_digest(text) from public,anon,authenticated,service_role;
create or replace function private.security_check_registration() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.email is not null and exists(select 1 from private.security_blocked_emails where digest=private.security_email_digest(new.email)) then
  raise exception 'Registration unavailable' using errcode='P0001';
 end if;
 return new;
end $$;
drop trigger if exists roforge_check_registration on auth.users;
create trigger roforge_check_registration before insert or update of email on auth.users
for each row execute function private.security_check_registration();

create or replace function public.security_record_submission_review(p_submission uuid,p_user uuid,p_reason text,p_hold boolean,p_lock boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare case_id uuid;
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN'; end if;
 if not exists(select 1 from public.community_submissions where id=p_submission and owner_id=p_user) then raise exception 'NOT_FOUND'; end if;
 insert into public.security_cases(submission_id,accused_id,reason,previous_status,publication_hold,lock_account)
 values(p_submission,p_user,left(p_reason,2000),'blocked',p_hold or p_lock,p_lock) returning id into case_id;
 if p_lock then
  insert into public.security_account_state(user_id,malware_lock_case_id) values(p_user,case_id)
  on conflict(user_id) do update set malware_lock_case_id=coalesce(public.security_account_state.malware_lock_case_id,excluded.malware_lock_case_id),updated_at=now();
 end if;
 return case_id;
end $$;
revoke all on function public.security_record_submission_review(uuid,uuid,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.security_record_submission_review(uuid,uuid,text,boolean,boolean) to service_role;

create or replace function private.security_release_case_lock() returns trigger
language plpgsql security definer set search_path='' as $$
declare next_case uuid;
begin
 if old.status='pending' and new.status<>'pending' and old.accused_id is not null then
  select id into next_case from public.security_cases
   where accused_id=old.accused_id and status='pending' and lock_account order by created_at limit 1;
  update public.security_account_state set malware_lock_case_id=next_case,updated_at=now()
   where user_id=old.accused_id and malware_lock_case_id=old.id;
 end if;
 return new;
end $$;
drop trigger if exists roforge_release_case_lock on public.security_cases;
create trigger roforge_release_case_lock after update of status on public.security_cases
for each row execute function private.security_release_case_lock();

create or replace function public.security_confirm_malicious(p_user uuid,p_case uuid,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare email text; penalty uuid; n integer;
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN'; end if;
 if not exists(select 1 from public.security_cases where id=p_case and accused_id=p_user and status='pending') then raise exception 'CASE_NOT_PENDING'; end if;
 select u.email into email from auth.users u where u.id=p_user;
 if not found then raise exception 'USER_NOT_FOUND'; end if;
 insert into public.security_account_state(user_id) values(p_user) on conflict do nothing;
 select least(warnings+1,100) into n from public.security_account_state where user_id=p_user for update;
 update public.security_account_state set warnings=n,permanently_banned=true,banned_until=null,updated_at=now() where user_id=p_user;
 if email is not null then
  insert into private.security_blocked_emails(digest,source_user) values(private.security_email_digest(email),p_user)
  on conflict(digest) do nothing;
 end if;
 insert into public.security_penalties(user_id,case_id,kind,warning_number,status,reason,ends_at)
 values(p_user,p_case,'malicious_upload',n,'active',left(p_reason,2000),null) returning id into penalty;
 return jsonb_build_object('permanent',true,'penalty_id',penalty);
end $$;
revoke all on function public.security_confirm_malicious(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.security_confirm_malicious(uuid,uuid,text) to service_role;

-- Reversing a permanent ban restores registration. Deleting an account alone preserves the ban.
create or replace function private.security_unblock_email() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.permanently_banned and not new.permanently_banned then
  delete from private.security_blocked_emails where source_user=new.user_id;
 end if;
 return new;
end $$;
drop trigger if exists roforge_unblock_email on public.security_account_state;
create trigger roforge_unblock_email after update of permanently_banned on public.security_account_state
for each row execute function private.security_unblock_email();

alter table public.security_cases add column if not exists version_id uuid references public.community_versions(id) on delete set null;
create or replace function public.security_record_version_review(p_version uuid,p_user uuid,p_reason text,p_hold boolean,p_lock boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare case_id uuid;
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN'; end if;
 if not exists(select 1 from public.community_versions where id=p_version and owner_id=p_user) then raise exception 'NOT_FOUND'; end if;
 insert into public.security_cases(version_id,accused_id,reason,previous_status,publication_hold,lock_account)
 values(p_version,p_user,left(p_reason,2000),'blocked',p_hold or p_lock,p_lock) returning id into case_id;
 if p_lock then
  insert into public.security_account_state(user_id,malware_lock_case_id) values(p_user,case_id)
  on conflict(user_id) do update set malware_lock_case_id=coalesce(public.security_account_state.malware_lock_case_id,excluded.malware_lock_case_id),updated_at=now();
 end if;
 return case_id;
end $$;
revoke all on function public.security_record_version_review(uuid,uuid,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.security_record_version_review(uuid,uuid,text,boolean,boolean) to service_role;

-- Reports still trigger a publication hold, without blocking community interactions.
create or replace function private.security_report_threshold() returns trigger
language plpgsql security definer set search_path='' as $$
declare owner_uuid uuid; state_now text; valid_count integer;
begin
 select owner_id,status into owner_uuid,state_now from public.community_submissions where id=new.submission_id for update;
 if state_now<>'approved' or owner_uuid is null then return new; end if;
 select count(distinct r.user_id) into valid_count from public.community_reports r join auth.users u on u.id=r.user_id
 where r.submission_id=new.submission_id and u.created_at<=now()-interval '10 minutes' and r.user_id<>owner_uuid;
 if valid_count<11 or exists(select 1 from public.security_cases where submission_id=new.submission_id and status='pending') then return new; end if;
 insert into public.security_cases(submission_id,accused_id,reason,previous_status,publication_hold)
 values(new.submission_id,owner_uuid,'11 ou mais denúncias independentes elegíveis: revisão preventiva',state_now,true);
 update public.community_submissions set status='review' where id=new.submission_id;
 return new;
end $$;
