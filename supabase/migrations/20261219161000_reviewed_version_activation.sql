-- Only staff-controlled server calls may activate a reviewed version.
create or replace function public.community_activate_version(p_version_id uuid)
returns boolean language plpgsql set search_path='' as $$
declare candidate public.community_versions%rowtype; previous public.community_submissions%rowtype;
begin
 select * into candidate from public.community_versions where id=p_version_id for update;
 if candidate.id is null then raise exception 'VERSION_NOT_FOUND'; end if;
 if candidate.status<>'review' or candidate.audit_status not in ('no-static-indicators','review-required')
    or coalesce(candidate.audit_summary->'antivirus'->>'status','unknown') not in ('clean','suspicious') then
  raise exception 'VERSION_AUDIT_NOT_CLEAN';
 end if;
 select * into previous from public.community_submissions where id=candidate.submission_id for update;
 if previous.id is null or previous.status<>'approved' or previous.owner_id<>candidate.owner_id
    or previous.version=candidate.version then raise exception 'VERSION_NOT_PROMOTABLE'; end if;
 update public.community_submissions set version=candidate.version,content_sha256=candidate.content_sha256,
   file_manifest=candidate.file_manifest,audit_status=candidate.audit_status,audit_summary=candidate.audit_summary,
   current_storage_prefix=candidate.storage_prefix,roforge_verified=false where id=candidate.submission_id;
 update public.community_versions set status='approved',published_at=now() where id=candidate.id;
 return true;
end $$;
revoke all on function public.community_activate_version(uuid) from public,anon,authenticated;
grant execute on function public.community_activate_version(uuid) to service_role;
