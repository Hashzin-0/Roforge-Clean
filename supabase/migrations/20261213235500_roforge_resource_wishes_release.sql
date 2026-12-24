-- Public release lifecycle, private wish list, and one-time notifications.
-- Only the server's service role can write these tables.
create table if not exists public.resource_launches (
 resource_key text primary key check(resource_key ~ '^(catalog:(skill|agent|mcp|api|asset|vault|diretriz|engine):[a-z0-9]+(-[a-z0-9]+)*|community:[0-9a-f-]{36})$'),
 availability text not null check(availability in ('available','development','soon')),
 title text not null check(length(title) between 1 and 160),
 target_url text not null check(length(target_url) between 1 and 500 and left(target_url,1)='/' and left(target_url,2)<>'//'),
 updated_at timestamptz not null default now(),
 released_at timestamptz,
 updated_by uuid references auth.users(id) on delete set null
);
create table if not exists public.resource_wishes (
 user_id uuid not null references auth.users(id) on delete cascade,
 resource_key text not null check(length(resource_key) between 12 and 180),
 created_at timestamptz not null default now(),
 primary key(user_id, resource_key)
);
create index if not exists resource_wishes_resource_idx on public.resource_wishes(resource_key);
alter table public.resource_launches enable row level security;
alter table public.resource_wishes enable row level security;
revoke all on table public.resource_launches,public.resource_wishes from anon,authenticated;
grant select,insert,update,delete on table public.resource_launches,public.resource_wishes to service_role;

alter table public.community_submissions add column if not exists availability text not null default 'available'
 check(availability in ('available','development','soon'));
alter table public.community_notifications add column if not exists target_url text
 check(target_url is null or (length(target_url)<=500 and left(target_url,1)='/' and left(target_url,2)<>'//'));
-- Client RLS continues to filter notification rows by recipient.
insert into public.resource_launches(resource_key,availability,title,target_url)
values
 ('catalog:vault:doom','development','Doom Vault','/catalogo/vault/doom'),
 ('catalog:engine:editor-jogo','development','EditorJogo','/engines/editor-jogo'),
 ('catalog:engine:geracao-3d','soon','Geração3D','/engines/geracao-3d')
on conflict(resource_key) do nothing;

create or replace function roforge_private.notify_resource_wishes(p_key text,p_title text,p_target text)
returns void language plpgsql security definer set search_path='' as $$
begin
 insert into public.community_notifications(recipient_id,submission_id,kind,title,body,event_key,target_url)
 select w.user_id, null, 'new_release', left('Lançamento: '||p_title,160),
 'Um recurso da sua lista de desejos acaba de ser lançado. Já está disponível no Roforge.',
 left('wishlist:'||p_key,220),p_target
 from public.resource_wishes w where w.resource_key=p_key
 on conflict(recipient_id,event_key) do nothing;
 delete from public.resource_wishes where resource_key=p_key;
end $$;
revoke all on function roforge_private.notify_resource_wishes(text,text,text) from public,anon,authenticated;

create or replace function roforge_private.resource_launch_notify()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.availability <> 'available' and new.availability='available' then
  new.released_at=now();
  perform roforge_private.notify_resource_wishes(new.resource_key,new.title,new.target_url);
 end if;
 return new;
end $$;
create trigger resource_launch_notify before update of availability on public.resource_launches
for each row execute function roforge_private.resource_launch_notify();
revoke all on function roforge_private.resource_launch_notify() from public,anon,authenticated;

create or replace function roforge_private.community_launch_notify()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.availability <> 'available' and new.availability='available' and new.status='approved' then
  perform roforge_private.notify_resource_wishes('community:'||new.id,new.title,'/catalogo/comunidade/'||new.id);
 end if;
 return new;
end $$;
create trigger community_launch_notify after update of availability on public.community_submissions
for each row execute function roforge_private.community_launch_notify();
revoke all on function roforge_private.community_launch_notify() from public,anon,authenticated;
