"use client";

import { useCallback, useSyncExternalStore } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { emptyNotifications, NotificationStore } from "./notification-store";

const stores = new Map<string, { store: NotificationStore; close: () => void }>();
let channelNumber = 0;
const snapshotEmpty = () => emptyNotifications;

function createStore(accountId: string) {
  const client = supabaseBrowser();
  const cancel = new AbortController();
  const store = new NotificationStore(async (suffix, method) => {
    const { data: { session } } = await client.auth.getSession();
    if (cancel.signal.aborted || session?.user.id !== accountId) throw new Error("Entre para consultar notificações.");
    const response = await fetch("/api/v1/community/notifications" + suffix, {
      method, cache: "no-store", signal: cancel.signal,
      headers: { Authorization: "Bearer " + session.access_token },
    });
    const result: unknown = await response.json();
    if (!response.ok) throw new Error("Não foi possível consultar ou atualizar as notificações.");
    return result;
  });
  const filter = { schema: "public", table: "community_notifications", filter: "recipient_id=eq." + accountId };
  function ingest(row: Record<string, unknown>, insert: boolean) {
    if (!cancel.signal.aborted && row.recipient_id === accountId) store.ingest(row, insert);
  }
  let seeded = false, connected = false, lastRepair = performance.now();
  const startup = window.setTimeout(() => {
    if (!seeded) { seeded = true; store.scheduleSnapshot(); }
  }, 750);
  const channel = client.channel("roforge-notification-inbox-" + (++channelNumber))
    .on("postgres_changes", { ...filter, event: "INSERT" }, ({ new: row }) => ingest(row, true))
    .on("postgres_changes", { ...filter, event: "UPDATE" }, ({ new: row }) => ingest(row, false))
    .subscribe((status) => {
      if (cancel.signal.aborted) return;
      connected = status === "SUBSCRIBED";
      if (!connected) return;
      window.clearTimeout(startup);
      if (seeded) store.repair();
      else { seeded = true; store.scheduleSnapshot(); }
      lastRepair = performance.now();
    });
  function repairOnFocus() {
    // Account-scoped repair is intentional when the socket is offline or
    // the tab returns after a while (e.g. missed cascading deletions). No timer
    // polls a healthy, visible tab.
    if (document.visibilityState !== "visible" || performance.now() - lastRepair < (connected ? 60_000 : 2000)) return;
    lastRepair = performance.now();
    store.repair();
  }
  window.addEventListener("focus", repairOnFocus);
  window.addEventListener("online", repairOnFocus);
  document.addEventListener("visibilitychange", repairOnFocus);
  return { store, close() {
    cancel.abort();
    window.clearTimeout(startup);
    window.removeEventListener("focus", repairOnFocus);
    window.removeEventListener("online", repairOnFocus);
    document.removeEventListener("visibilitychange", repairOnFocus);
    store.dispose();
    void client.removeChannel(channel);
  } };
}

export function useNotifications(accountId: string | null, inbox = false) {
  const subscribe = useCallback((notify: () => void) => {
    if (!accountId) return () => {};
    let entry = stores.get(accountId);
    if (!entry) { entry = createStore(accountId); stores.set(accountId, entry); }
    const owned = entry;
    const unsubscribe = owned.store.subscribe(notify, inbox);
    return () => {
      unsubscribe();
      if (!owned.store.size && stores.get(accountId) === owned) {
        stores.delete(accountId);
        owned.close();
      }
    };
  }, [accountId, inbox]);
  const snapshot = useCallback(() => accountId ? stores.get(accountId)?.store.snapshot() ?? emptyNotifications : emptyNotifications, [accountId]);
  const view = useSyncExternalStore(subscribe, snapshot, snapshotEmpty);
  const mark = useCallback((id?: string) => accountId ? stores.get(accountId)?.store.mark(id) : undefined, [accountId]);
  return { ...view, mark };
}
