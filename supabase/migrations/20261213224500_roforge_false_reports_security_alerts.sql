-- Deliberate false reporting is distinct from a good-faith report dismissed after review.
create or replace function public.security_confirm_abusive_report(p_report uuid,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.community_reports%rowtype; ends timestamptz; penalty uuid;
begin
 if auth.role()<>'service_role' then raise exception 'FORBIDDEN'; end if;
 if char_length(btrim(p_reason))<30 then raise exception 'DOCUMENTED_EVIDENCE_REQUIRED'; end if;
 select * into r from public.community_reports where id=p_report for update;
 if r.id is null or r.user_id is null then raise exception 'REPORT_NOT_FOUND'; end if;
 if not exists(select 1 from public.security_cases where submission_id=r.submission_id
   and status='approved' and resolved_at is not null) then raise exception 'RESOURCE_NOT_CLEARED'; end if;
 if exists(select 1 from public.security_penalties where user_id=r.user_id and kind='fraudulent_report'
   and reason like 'Report '||p_report::text||'%') then raise exception 'REPORT_ALREADY_SANCTIONED'; end if;
 ends:=now()+interval '6 hours';
 insert into public.security_penalties(user_id,kind,status,warning_number,reason,ends_at)
 values(r.user_id,'fraudulent_report','active',0,'Report '||p_report::text||': '||left(p_reason,1700),ends) returning id into penalty;
 insert into public.security_account_state(user_id,banned_until) values(r.user_id,ends)
 on conflict(user_id) do update set banned_until=greatest(coalesce(public.security_account_state.banned_until,ends),ends),updated_at=now();
 return jsonb_build_object('penalty_id',penalty,'banned_until',ends);
end $$;
revoke all on function public.security_confirm_abusive_report(uuid,text) from public,anon,authenticated;
grant execute on function public.security_confirm_abusive_report(uuid,text) to service_role;
-- Minimal persistent security event not exposing private antivirus details to public APIs.
create or replace function private.security_notice_on_case() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' and new.submission_id is not null then
  insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key)
  select w.watcher_id,new.submission_id,'security','Recurso temporariamente indisponível',
   'Recurso em análise de segurança. Downloads e instalação foram suspensos.',
   'security-freeze:'||new.id::text from public.community_submission_watches w
   where w.submission_id=new.submission_id and w.on_security
  on conflict(recipient_id,event_key) do nothing;
 end if;
 return new;
end $$;
create trigger security_case_watch_notice after insert on public.security_cases
 for each row execute function private.security_notice_on_case();
-- Prohibit fake per-account self-reports at database trigger as a second layer.
