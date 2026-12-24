create table public.training_runs (
 id uuid primary key default gen_random_uuid(),
 created_by uuid not null references auth.users(id),
 config jsonb not null,
 status text not null default 'queued' check (status in ('queued','running','stopping','stopped','completed','failed')),
 cycle integer not null default 0,
 metrics jsonb not null default '{}',
 hardware jsonb not null default '{}',
 lease_id uuid,
 lease_until timestamptz,
 error text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.training_runs enable row level security;
revoke all on public.training_runs from anon, authenticated;
grant all on public.training_runs to service_role;
create index training_runs_queue on public.training_runs(status, created_at);
-- Only the trusted worker (service role) can acquire a lease.
create function public.claim_training_run() returns setof public.training_runs
language plpgsql security definer set search_path = public as $$
declare job public.training_runs;
begin
 update training_runs set status='stopped',lease_id=null,lease_until=null,updated_at=now()
 where status='stopping' and (lease_until is null or lease_until < now());
 select * into job from training_runs
 where status='queued' or (status='running' and lease_until < now())
 order by created_at for update skip locked limit 1;
 if not found then return; end if;
 update training_runs set status='running',lease_id=gen_random_uuid(),
 lease_until=now()+interval '5 minutes',updated_at=now()
 where id=job.id returning * into job;
 return next job;
end $$;
revoke all on function public.claim_training_run() from public, anon, authenticated;
grant execute on function public.claim_training_run() to service_role;
