alter table public.training_runs add column retry_after timestamptz;

-- Readiness does not impose a daily or lifetime quota.
create function public.training_actions_ready() returns boolean
language sql security definer set search_path = public as $$
 select exists(select 1 from training_runs
   where config->>'executor'='actions' and config->>'mode'='features'
   and (retry_after is null or retry_after <= now())
   and (status='queued' or (status='running' and lease_until < now())));
$$;
create function public.claim_training_actions_slice() returns setof public.training_runs
language plpgsql security definer set search_path = public as $$
declare job public.training_runs;
begin
 update training_runs set status='stopped',lease_id=null,lease_until=null,updated_at=now()
 where status='stopping' and (lease_until is null or lease_until < now());
 select * into job from training_runs
 where config->>'executor'='actions' and config->>'mode'='features'
 and (retry_after is null or retry_after <= now())
 and (status='queued' or (status='running' and lease_until < now()))
 order by updated_at for update skip locked limit 1;
 if not found then return; end if;
 update training_runs set status='running',lease_id=gen_random_uuid(),lease_until=now()+interval '5 minutes',
 retry_after=null,updated_at=now() where id=job.id returning * into job;
 return next job;
end $$;
-- Local workers cannot claim Actions jobs.
create or replace function public.claim_training_run_for_executor(p_executor text)
returns setof public.training_runs language plpgsql security definer set search_path = public as $$
declare job public.training_runs;
begin
 if p_executor is distinct from 'local' then raise exception 'Executor inválido'; end if;
 update training_runs set status='stopped',lease_id=null,lease_until=null,updated_at=now()
 where status='stopping' and (lease_until is null or lease_until < now());
 select * into job from training_runs
 where coalesce(config->>'executor','local')='local'
 and (retry_after is null or retry_after <= now())
 and (status='queued' or (status='running' and lease_until < now()))
 order by created_at for update skip locked limit 1;
 if not found then return; end if;
 update training_runs set status='running',lease_id=gen_random_uuid(),
 lease_until=now()+interval '5 minutes',updated_at=now()
 where id=job.id returning * into job;
 return next job;
end $$;
revoke all on function public.training_actions_ready() from public, anon, authenticated;
revoke all on function public.claim_training_actions_slice() from public, anon, authenticated;
grant execute on function public.training_actions_ready() to service_role;
grant execute on function public.claim_training_actions_slice() to service_role;
