"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase/client";
import {
  missingProjectFeed, patchProject, PROJECT_COLUMNS, PROJECT_LIMIT, ProjectDeltaBuffer, projectChangeSchema,
  projectFeedSchema, projectSummarySchema, type ProjectSummary,
} from "./project-feed";

type ProjectNotice = { id: string; summary: ProjectSummary | null };
type Listener = { activeId: () => string | null; onActive: (notice: ProjectNotice) => void };
type View = { ownerId: string | null; projects: ProjectSummary[]; loading: boolean; error: string | null };
type LocalWrite = ProjectNotice & { generation: number };
type Scope = { ownerId: string; record: (notice: ProjectNotice) => void; hint: (id: string) => ProjectSummary | null | undefined };

const empty: ProjectSummary[] = [];
// Supabase reuses channels by topic. Wait for an older editor's leave before
// subscribing with the same private topic (route remount / Strict Mode).
const leaving = new Map<string, Promise<unknown>>();
function remove(client: ReturnType<typeof supabaseBrowser>, channel: RealtimeChannel) {
  const promise = client.removeChannel(channel).catch(() => undefined);
  leaving.set(channel.topic, promise);
  void promise.finally(() => {
    if (leaving.get(channel.topic) === promise) leaving.delete(channel.topic);
  });
}

export function useCloudProjectIndex(ownerId: string | null, listener: Listener) {
  const [view, setView] = useState<View>({ ownerId: null, projects: empty, loading: false, error: null });
  const viewer = useRef(ownerId);
  const callbacks = useRef(listener);
  const scope = useRef<Scope | null>(null);
  useEffect(() => {
    viewer.current = ownerId;
    callbacks.current = listener;
  });

  useEffect(() => {
    if (!ownerId) {
      setView({ ownerId: null, projects: empty, loading: false, error: null });
      return;
    }
    const client = supabaseBrowser();
    const aborter = new AbortController();
    const feed = new ProjectDeltaBuffer();
    let rows: ProjectSummary[] = [];
    let hasTail = false, tailRead = false;
    let loading = true, error: string | null = null;
    let mode: "probe" | "feed" | "legacy" = "probe";
    const isLegacy = () => mode === "legacy";
    let channel: ReturnType<typeof client.channel> | null = null;
    let wake: number | undefined;
    let syncing = false, resync = false, lastSync = -Infinity, retry = 0;
    let generation = 0;
    const localWrites = new Map<string, LocalWrite>();
    const tombstones = new Set<string>();
    const recent = new Map<string, ProjectSummary>();
    const current = () => !aborter.signal.aborted && viewer.current === ownerId;
    const publish = () => {
      if (!current()) return;
      const visible = rows.slice(0, PROJECT_LIMIT);
      setView((prev) => prev.ownerId === ownerId && prev.loading === loading && prev.error === error &&
        visible.length === prev.projects.length && visible.every((row, index) => row === prev.projects[index])
        ? prev : { ownerId, projects: visible, loading, error });
    };

    async function fillTail() {
      if (!current() || !hasTail || tailRead || rows.length >= PROJECT_LIMIT) return;
      tailRead = true;
      const last = rows[rows.length - 1];
      const demand = PROJECT_LIMIT + 1 - rows.length;
      try {
        let query = client.from("ui_projects").select(PROJECT_COLUMNS).eq("owner_id", ownerId!);
        if (last) query = query.or(`updated_at.lt.${last.updated_at},and(updated_at.eq.${last.updated_at},id.lt.${last.id})`);
        const { data, error } = await query
          .order("updated_at", { ascending: false }).order("id", { ascending: false })
          .limit(demand).abortSignal(aborter.signal);
        if (!current() || error) return;
        for (const item of projectSummarySchema.array().parse(data ?? [])) {
          if (!tombstones.has(item.id)) rows = patchProject(rows, item.id, item);
        }
        hasTail = rows.length > PROJECT_LIMIT || (data?.length ?? 0) >= demand;
        publish();
      } finally { tailRead = false; }
    }

    function patch(notice: ProjectNotice, authoritative: boolean) {
      const { id, summary } = notice;
      if (authoritative && summary) tombstones.delete(id);
      if (summary && tombstones.has(id)) return;
      if (!summary) {
        tombstones.add(id);
        if (tombstones.size > 512) tombstones.delete(tombstones.values().next().value!);
      }
      rows = patchProject(rows, id, summary);
      if (summary) {
        const seen = recent.get(id);
        const [latest] = patchProject(seen ? [seen] : [], id, summary);
        recent.delete(id);
        recent.set(id, latest);
        if (recent.size > 512) recent.delete(recent.keys().next().value!);
      } else recent.delete(id);
      if (rows.length > PROJECT_LIMIT) hasTail = true;
    }

    function noticeActive(notice: ProjectNotice) {
      if (notice.id === callbacks.current.activeId()) callbacks.current.onActive(notice);
    }

    function applyBuffered() {
      let active: ProjectNotice | null = null;
      for (const { id, summary } of feed.drain()) {
        patch({ id, summary }, true);
        if (id === callbacks.current.activeId() && active?.summary !== null) active = { id, summary };
      }
      if (active) noticeActive(active);
      publish();
      if (!syncing) void fillTail().catch(() => {});
    }

    function restore(snapshot: ProjectSummary[], started: number) {
      // Keep local save/delete acknowledgements that arrived during this read.
      rows = snapshot;
      for (const row of snapshot) tombstones.delete(row.id);
      recent.clear();
      hasTail = snapshot.length > PROJECT_LIMIT;
      for (const [id, mutation] of localWrites) {
        if (mutation.generation > started) patch(mutation, false);
        else localWrites.delete(id);
      }
    }

    const control: Scope = { ownerId, hint(id) {
      return tombstones.has(id) ? null : recent.get(id) ?? rows.find((row) => row.id === id);
    }, record(notice) {
      if (!current()) return;
      const write = { ...notice, generation: ++generation };
      localWrites.set(notice.id, write);
      if (localWrites.size > 512) localWrites.delete(localWrites.keys().next().value!);
      patch(write, false);
      publish();
      void fillTail().catch(() => {});
    } };
    scope.current = control;
    publish();

    async function startLegacy() {
      if (channel) remove(client, channel);
      mode = "legacy";
      // Do not listen for unscoped DELETE events: Postgres Changes cannot apply
      // RLS to deleted rows. Until migration, scoped snapshot repair on rejoin
      // and focus observes deletes without subscribing to other owners' IDs.
      const filter = { schema: "public", table: "ui_projects", filter: "owner_id=eq." + ownerId };
      function onRow(raw: Record<string, unknown>) {
        if (!current() || raw.owner_id !== ownerId) return;
        const parsed = projectSummarySchema.safeParse(raw);
        if (!parsed.success) { schedule(); return; }
        const notice = { id: parsed.data.id, summary: parsed.data };
        control.record(notice);
        noticeActive(notice);
      }
      const topic = "roforge-ui-project-list-" + ownerId;
      await leaving.get("realtime:" + topic);
      if (!current()) return;
      await new Promise<void>((resolve) => {
        let first = true;
        const timeout = window.setTimeout(() => { first = false; resolve(); }, 750);
        aborter.signal.addEventListener("abort", () => { window.clearTimeout(timeout); resolve(); }, { once: true });
        channel = client.channel(topic)
          .on("postgres_changes", { ...filter, event: "INSERT" }, (event) => onRow(event.new))
          .on("postgres_changes", { ...filter, event: "UPDATE" }, (event) => onRow(event.new))
          .subscribe((status) => {
            if (!current() || status !== "SUBSCRIBED") return;
            window.clearTimeout(timeout);
            if (first) { first = false; resolve(); }
            else schedule();
          });
      });
    }

    async function readLegacy(activeId: string | null, started: number) {
      // Read only the summary for the open project if not in the bounded list;
      // the hook fetches the document only when its revision actually changed.
      const result = await client.from("ui_projects").select(PROJECT_COLUMNS)
        .eq("owner_id", ownerId!).order("updated_at", { ascending: false }).order("id", { ascending: false })
        .limit(PROJECT_LIMIT + 1).abortSignal(aborter.signal);
      if (!current()) return;
      if (result.error) throw result.error;
      restore(projectSummarySchema.array().parse(result.data ?? []), started);
      if (!activeId || callbacks.current.activeId() !== activeId) return;
      const listed = rows.find((row) => row.id === activeId);
      if (listed) { noticeActive({ id: activeId, summary: listed }); return; }
      if (!hasTail) { noticeActive({ id: activeId, summary: null }); return; }
      const active = await client.from("ui_projects").select(PROJECT_COLUMNS).eq("owner_id", ownerId!)
        .eq("id", activeId).abortSignal(aborter.signal).maybeSingle();
      if (current() && !active.error) noticeActive({ id: activeId, summary: active.data ? projectSummarySchema.parse(active.data) : null });
    }

    async function sync() {
      if (!current()) return;
      if (syncing) { resync = true; return; }
      syncing = true;
      resync = false;
      lastSync = performance.now();
      const initialCursor = feed.cursor;
      try {
        const activeId = callbacks.current.activeId();
        const started = generation;
        if (mode === "legacy") {
          await readLegacy(activeId, started);
        } else {
          let more = false;
          for (let page = 0; page < 4; page++) {
            const after = feed.cursor;
            const result = await client.rpc("roforge_read_project_feed", { p_after: after, p_active_id: activeId })
              .abortSignal(aborter.signal);
            if (!current()) return;
            if (mode === "probe" && missingProjectFeed(result.error)) {
              await startLegacy();
              if (!current()) return;
              await readLegacy(activeId, started);
              break;
            }
            if (result.error) throw result.error;
            const response = projectFeedSchema.parse(result.data);
            mode = "feed";
            if (response.type === "snapshot") {
              // An event may have advanced the cursor during this request.
              if (feed.cursor !== after) { resync = true; break; }
              restore(response.projects, started);
              feed.reset(response.cursor);
              if (activeId && !localWrites.has(activeId)) noticeActive({ id: activeId, summary: response.active });
              applyBuffered();
              break;
            }
            for (const change of response.changes) feed.add(change);
            applyBuffered();
            more = response.has_more;
            if (!more && !feed.gap) break;
          }
          if (more || feed.gap) resync = true;
        }
        error = null;
      } catch (cause) {
        if (!current()) return;
        error = cause instanceof Error ? cause.message : "Não foi possível consultar os projetos na nuvem.";
      } finally {
        syncing = false;
        loading = false;
        publish();
        if (current() && !error) {
          void fillTail().catch(() => {});
          if (!resync || feed.cursor !== initialCursor) retry = 0;
          if (resync && retry < 3) schedule(400 * 2 ** retry++);
        }
      }
    }

    function schedule(delay = 80) {
      if (!current() || wake !== undefined) return;
      wake = window.setTimeout(() => { wake = undefined; void sync(); }, delay);
    }

    // Read even when the socket is blocked. Keep reconnect/focus as repair,
    // never a periodic catalogue/document poll.
    const startup = window.setTimeout(() => schedule(0), 750);
    const topic = "roforge-ui-projects:" + ownerId;
    void (async () => {
      await leaving.get("realtime:" + topic);
      if (!current() || isLegacy()) return;
      channel = client.channel(topic, { config: { private: true } })
        .on("broadcast", { event: "project" }, ({ payload }) => {
          if (!current() || isLegacy()) return;
          const parsed = projectChangeSchema.safeParse(payload);
          if (!parsed.success) { schedule(); return; }
          feed.add(parsed.data);
          applyBuffered();
          if (feed.gap) schedule();
        }).subscribe((status) => {
          if (!current() || mode === "legacy" || status !== "SUBSCRIBED") return;
          window.clearTimeout(startup);
          schedule(0);
        });
    })().catch(() => {});
    const onFocus = () => {
      if (document.visibilityState === "visible" && performance.now() - lastSync > 2000) schedule();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      aborter.abort();
      window.clearTimeout(startup);
      window.clearTimeout(wake);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      if (channel) remove(client, channel);
      if (scope.current === control) scope.current = null;
    };
  }, [ownerId]);

  const record = useCallback((forOwner: string, notice: ProjectNotice) => {
    if (scope.current?.ownerId === forOwner) scope.current.record(notice);
  }, []);
  const hint = useCallback((forOwner: string, id: string) =>
    scope.current?.ownerId === forOwner ? scope.current.hint(id) : undefined, []);
  return {
    projects: view.ownerId === ownerId ? view.projects : empty,
    listLoading: Boolean(ownerId) && (view.ownerId !== ownerId || view.loading),
    listError: view.ownerId === ownerId ? view.error : null,
    record, hint,
  };
}
