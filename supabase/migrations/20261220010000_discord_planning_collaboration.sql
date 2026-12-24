create table public.discord_memory_settings (
 discord_id text primary key check(discord_id ~ '^[0-9]{17,20}$'),
 memory_enabled boolean not null default true,
 history jsonb not null default '[]' check(jsonb_typeof(history)='array'),
 revision bigint not null default 0, epoch bigint not null default 0
);
create table public.discord_plans (
 id uuid primary key default gen_random_uuid(),
 guild_id text not null, owner_id text not null, member_ids text[] not null default '{}',
 title text not null default 'Planejamento', private_chat boolean not null default false,
 summary text not null default '', entries jsonb not null default '[]' check(jsonb_typeof(entries)='array'),
 revision bigint not null default 0, active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index discord_plans_guild on public.discord_plans(guild_id,active);
create table public.discord_project_settings (
 project_id uuid primary key references public.ui_projects(id) on delete cascade,
 shared_memory boolean not null default true,
 history jsonb not null default '[]' check(jsonb_typeof(history)='array'),
 revision bigint not null default 0
);
create table public.discord_project_invites (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.ui_projects(id) on delete cascade,
 recipient_discord_id text not null, recipient_user_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted','revoked')),
 expires_at timestamptz not null default now()+interval '7 days',
 unique(project_id,recipient_user_id)
);
alter table public.discord_memory_settings enable row level security;
alter table public.discord_plans enable row level security;
alter table public.discord_project_settings enable row level security;
alter table public.discord_project_invites enable row level security;
revoke all on public.discord_memory_settings,public.discord_plans,public.discord_project_settings,public.discord_project_invites from anon,authenticated;
grant all on public.discord_memory_settings,public.discord_plans,public.discord_project_settings,public.discord_project_invites to service_role;
create table public.discord_project_proposals (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.ui_projects(id) on delete cascade,
 author_id text not null, payload jsonb not null, status text not null default 'draft' check(status in ('draft','pending','approved','rejected')),
 created_at timestamptz not null default now()
);
alter table public.discord_project_proposals enable row level security;
revoke all on public.discord_project_proposals from anon,authenticated;
grant all on public.discord_project_proposals to service_role;
create table public.discord_task_watches (
 discord_id text not null references public.discord_accounts(discord_id) on delete cascade,
 task_id uuid not null, next_check timestamptz not null default now(),
 primary key(discord_id,task_id)
);
alter table public.discord_task_watches enable row level security;
revoke all on public.discord_task_watches from anon,authenticated;
grant all on public.discord_task_watches to service_role;
create index discord_task_watches_due on public.discord_task_watches(next_check);

create table public.discord_account_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 auto_approve boolean not null default true
);
alter table public.discord_account_settings enable row level security;
revoke all on public.discord_account_settings from anon,authenticated;
grant all on public.discord_account_settings to service_role;
