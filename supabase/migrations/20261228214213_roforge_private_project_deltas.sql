-- Private, bounded project metadata history. Neither the history nor the signal
-- contains document_json. Revisions are assigned under a per-owner row lock,
-- in the same transaction as the project change, not from wall-clock time.
create table public.roforge_project_feed_heads (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0)
);

create table public.roforge_project_feed_changes (
  owner_id uuid not null references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  project_id uuid not null,
  summary jsonb,
  primary key (owner_id, revision)
);

alter table public.roforge_project_feed_heads enable row level security;
alter table public.roforge_project_feed_changes enable row level security;
revoke all on public.roforge_project_feed_heads, public.roforge_project_feed_changes
  from public, anon, authenticated;
grant select on public.roforge_project_feed_heads, public.roforge_project_feed_changes to authenticated;
create policy roforge_project_feed_heads_self on public.roforge_project_feed_heads
  for select to authenticated using (owner_id = (select auth.uid()));
create policy roforge_project_feed_changes_self on public.roforge_project_feed_changes
  for select to authenticated using (owner_id = (select auth.uid()));

-- Restrictive guards keep these topics private even if other features have
-- permissive Realtime policies. Clients cannot impersonate the database feed.
create policy "roforge project feed scope"
  on realtime.messages as restrictive for select to anon, authenticated
  using (
    coalesce((select realtime.topic()) not like 'roforge-ui-projects:%', true)
    or (select realtime.topic()) = 'roforge-ui-projects:' || (select auth.uid())::text
  );
create policy "roforge project feed read"
  on realtime.messages for select to authenticated
  using (extension = 'broadcast'
    and (select realtime.topic()) = 'roforge-ui-projects:' || (select auth.uid())::text);
create policy "roforge project feed database only"
  on realtime.messages as restrictive for insert to anon, authenticated
  with check (coalesce((select realtime.topic()) not like 'roforge-ui-projects:%', true));

create function public.roforge_record_project_change(p_owner uuid, p_id uuid, p_summary jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_revision bigint;
begin
  -- auth.users erasure already cascades to the feed; don't recreate it.
  if not exists (select from auth.users where id = p_owner) then return; end if;

  insert into public.roforge_project_feed_heads as head(owner_id, revision)
    values (p_owner, 1)
    on conflict (owner_id) do update set revision = head.revision + 1
    returning revision into v_revision;
  insert into public.roforge_project_feed_changes(owner_id, revision, project_id, summary)
    values (p_owner, v_revision, p_id, p_summary);
  delete from public.roforge_project_feed_changes
    where owner_id = p_owner and revision <= v_revision - 512;

  begin
    perform realtime.send(
      jsonb_build_object('revision', v_revision, 'id', p_id, 'summary', p_summary),
      'project', 'roforge-ui-projects:' || p_owner::text, true
    );
  exception when others then
    -- Do not fail the save if the best-effort Realtime transport is unavailable.
    -- The committed log is authoritative on reconnect.
    raise log 'Roforge project feed realtime signal failed (%).', SQLSTATE;
  end;
end;
$$;
revoke all on function public.roforge_record_project_change(uuid,uuid,jsonb) from public, anon, authenticated;

create function public.roforge_ui_project_summary(p_row public.ui_projects)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_row.id, 'name', p_row.name, 'updated_at', p_row.updated_at,
    'live_revision', p_row.live_revision, 'live_session_id', p_row.live_session_id
  )
$$;
revoke all on function public.roforge_ui_project_summary(public.ui_projects) from public, anon;
grant execute on function public.roforge_ui_project_summary(public.ui_projects) to authenticated;

create function public.roforge_capture_ui_project_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform public.roforge_record_project_change(old.owner_id, old.id, null);
    return null;
  end if;
  if tg_op = 'UPDATE' then
    if old.id is distinct from new.id or old.owner_id is distinct from new.owner_id then
      perform public.roforge_record_project_change(old.owner_id, old.id, null);
    elsif public.roforge_ui_project_summary(old) = public.roforge_ui_project_summary(new) then
      return null;
    end if;
  end if;
  perform public.roforge_record_project_change(new.owner_id, new.id, public.roforge_ui_project_summary(new));
  return null;
end;
$$;
revoke all on function public.roforge_capture_ui_project_change() from public, anon, authenticated;
create trigger roforge_ui_project_feed
  after insert or update or delete on public.ui_projects
  for each row execute function public.roforge_capture_ui_project_change();

-- One consistent snapshot of revision and rows. Cold entry or expired replay
-- gets only the first 101 summaries; all other reads are ordered delta pages.
create function public.roforge_read_project_feed(p_after bigint default null, p_active_id uuid default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with actor as (select auth.uid() as id),
  scope as (
    select actor.id, coalesce(head.revision, 0) as head
    from actor left join public.roforge_project_feed_heads head on head.owner_id = actor.id
  )
  select case
    when scope.id is null then null
    when p_after is null or p_after < greatest(scope.head - 512, 0) or p_after > scope.head then
      jsonb_build_object(
        'type', 'snapshot', 'cursor', scope.head,
        'projects', coalesce((
          select jsonb_agg(summary order by updated_at desc, id desc)
          from (
            select p.id, p.updated_at, public.roforge_ui_project_summary(p) as summary
            from public.ui_projects p where p.owner_id = scope.id
            order by p.updated_at desc, p.id desc limit 101
          ) recent
        ), '[]'::jsonb),
        'active', (select public.roforge_ui_project_summary(p) from public.ui_projects p
          where p.owner_id = scope.id and p.id = p_active_id)
      )
    else (
      select jsonb_build_object(
        'type', 'delta', 'cursor', coalesce(max(revision), p_after),
        'has_more', coalesce(max(revision), p_after) < scope.head,
        'changes', coalesce(jsonb_agg(
          jsonb_build_object('revision', revision, 'id', project_id, 'summary', summary)
          order by revision
        ), '[]'::jsonb)
      )
      from (
        select e.revision, e.project_id, e.summary from public.roforge_project_feed_changes e
        where e.owner_id = scope.id and e.revision > p_after
        order by e.revision limit 128
      ) page
    )
    end
  from scope
$$;
revoke all on function public.roforge_read_project_feed(bigint,uuid) from public, anon;
grant execute on function public.roforge_read_project_feed(bigint,uuid) to authenticated;

-- Preserve the previous RPC for old clients. The web editor can now receive the
-- canonical summary in the save response without another SELECT round trip.
create function public.save_live_ui_project_summary(p_id uuid, p_expected_revision bigint, p_document jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_summary jsonb;
begin
  perform public.save_live_ui_project(p_id, p_expected_revision, p_document);
  select public.roforge_ui_project_summary(p) into strict v_summary
    from public.ui_projects p where p.id = p_id and p.owner_id = auth.uid();
  return v_summary;
end;
$$;
revoke all on function public.save_live_ui_project_summary(uuid,bigint,jsonb) from public, anon;
grant execute on function public.save_live_ui_project_summary(uuid,bigint,jsonb) to authenticated;
