create function public.claim_training_run_for_executor(p_executor text)
returns setof public.training_runs
language plpgsql security definer set search_path = public as $$
declare job public.training_runs;
begin
 if p_executor not in ('local','actions') or p_executor is null then
  raise exception 'Executor inválido';
 end if;
 update training_runs set status='stopped',lease_id=null,lease_until=null,updated_at=now()
 where status='stopping' and (lease_until is null or lease_until < now());
 select * into job from training_runs
 where coalesce(config->>'executor','local')=p_executor
 and (status='queued' or (status='running' and lease_until < now()))
 order by created_at for update skip locked limit 1;
 if not found then return; end if;
 update training_runs set status='running',lease_id=gen_random_uuid(),
 lease_until=now()+interval '5 minutes',updated_at=now()
 where id=job.id returning * into job;
 return next job;
end $$;
revoke all on function public.claim_training_run_for_executor(text) from public, anon, authenticated;
grant execute on function public.claim_training_run_for_executor(text) to service_role;
create or replace function public.claim_training_run() returns setof public.training_runs
language sql security definer set search_path = public as $$
 select * from public.claim_training_run_for_executor('local');
$$;
revoke all on function public.claim_training_run() from public, anon, authenticated;
grant execute on function public.claim_training_run() to service_role;
