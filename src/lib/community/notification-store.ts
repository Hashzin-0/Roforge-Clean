import { z } from "zod";

const timestamp = z.string().datetime({ offset: true });
export const notificationRow = z.object({
  id: z.string().uuid(),
  kind: z.string(),
  title: z.string(),
  body: z.string(),
  submission_id: z.string().uuid().nullable(),
  target_url: z.string().nullable().optional().transform((url) =>
    url?.startsWith("/") && !url.startsWith("//") && !url.includes("\\") && !/[\r\n\t]/.test(url) ? url : null),
  namespace: z.enum(["v3", "v3.5"]).optional(),
  created_at: timestamp,
  read_at: timestamp.nullable(),
});
export type NotificationRow = z.output<typeof notificationRow>;
export type NotificationView = {
  rows: NotificationRow[]; unread: number; loading: boolean; error: string | null;
};
type Change = { row: NotificationRow; insert: boolean; version: number };
type Request = (suffix: string, method?: "PATCH" | "POST") => Promise<unknown>;

const WINDOW = 30;
const countResponse = z.object({ unread: z.number().int().nonnegative() });
export const emptyNotifications: NotificationView = { rows: [], unread: 0, loading: false, error: null };

function merge(rows: NotificationRow[], next: NotificationRow, insert: boolean) {
  const current = rows.find((row) => row.id === next.id);
  if (!current && !insert) return rows;
  const updated = {
    ...next,
    namespace: next.namespace ?? current?.namespace,
    // There is no mark-as-unread action. A delayed INSERT or mutation response
    // must not undo a read already received from another device.
    read_at: current?.read_at ?? next.read_at,
  };
  if (current && JSON.stringify(current) === JSON.stringify(updated)) return rows;
  return [...rows.filter((row) => row.id !== next.id), updated]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)).slice(0, WINDOW);
}

export class NotificationStore {
  private listeners = new Set<() => void>();
  private inboxes = 0;
  private version = 0;
  private changes = new Map<string, Change>();
  private fetchingPage: Promise<void> | null = null;
  private counting: Promise<void> | null = null;
  private countTimer: ReturnType<typeof setTimeout> | null = null;
  private lookups = new Set<string>();
  private observed = new Map<string, string>();
  private disposed = false;
  private view = emptyNotifications;
  private hasCount = false;
  private pageHasLoaded = false;
  private snapshotTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingCount = false;
  private started = false;
  private pageIncludedCount = false;

  constructor(private request: Request) {}

  snapshot = () => this.view;

  subscribe(listener: () => void, inbox: boolean) {
    this.listeners.add(listener);
    if (inbox) {
      this.inboxes++;
      if (this.started && !this.pageHasLoaded) this.scheduleSnapshot();
      if (this.pageHasLoaded) {
        for (const row of this.view.rows) {
          if (row.submission_id && !row.namespace && !row.target_url) void this.resolveNamespace(row.id);
        }
      }
    }
    return () => {
      this.listeners.delete(listener);
      if (inbox) this.inboxes--;
    };
  }

  get size() { return this.listeners.size; }

  scheduleSnapshot() {
    if (this.disposed || this.snapshotTimer !== null) return;
    // Bell and inbox subscribe in the same React commit. Choose a single seed.
    this.started = true;
    this.snapshotTimer = setTimeout(() => {
      this.snapshotTimer = null;
      if (this.inboxes && !this.pageHasLoaded) void this.refreshPage(!this.hasCount);
      else if (!this.hasCount) void this.refreshCount();
    }, 0);
  }

  repair() {
    if (this.inboxes) void this.refreshPage(true);
    else void this.refreshCount();
  }

  private publish(next: Partial<NotificationView>) {
    if (this.disposed) return;
    const updated = { ...this.view, ...next };
    if (Object.keys(next).every((key) => updated[key as keyof NotificationView] === this.view[key as keyof NotificationView])) return;
    this.view = updated;
    for (const listener of this.listeners) listener();
  }

  private change(row: NotificationRow, insert: boolean) {
    if ((!this.inboxes && !this.pageHasLoaded) || this.disposed) return;
    const prior = this.changes.get(row.id);
    const current = this.view.rows.find((item) => item.id === row.id);
    const known = row.namespace ?? current?.namespace ??
      (row.submission_id ? this.view.rows.find((item) => item.submission_id === row.submission_id)?.namespace : undefined);
    const next = { ...row, namespace: known, read_at: current?.read_at ?? prior?.row.read_at ?? row.read_at };
    const rows = merge(this.view.rows, next, insert);
    this.changes.set(next.id, { row: next, insert: insert || Boolean(prior?.insert), version: ++this.version });
    if (this.changes.size > 256) this.changes.delete(this.changes.keys().next().value!);
    this.publish({ rows });
    if (this.inboxes && insert && next.submission_id && !next.namespace && !next.target_url &&
      rows.some((item) => item.id === next.id)) void this.resolveNamespace(next.id);
  }

  ingest(raw: unknown, insert: boolean) {
    const parsed = notificationRow.safeParse(raw);
    if (!parsed.success || this.disposed) return;
    const key = parsed.data.id + (insert ? ":insert" : ":update");
    const stamp = parsed.data.read_at ?? parsed.data.created_at;
    if (this.observed.get(key) === stamp) return;
    this.observed.set(key, stamp);
    if (this.observed.size > 256) this.observed.delete(this.observed.keys().next().value!);
    this.change(parsed.data, insert);
    // Postgres Changes under RLS does not expose the old read_at. Count once
    // per burst instead of guessing, or downloading the entire inbox.
    if (insert ? !parsed.data.read_at : true) this.debounceCount();
  }

  private async resolveNamespace(id: string) {
    if (this.lookups.has(id)) return;
    this.lookups.add(id);
    try {
      const { result } = z.object({ result: notificationRow }).parse(await this.request("/" + id));
      const current = this.view.rows.find((row) => row.id === id);
      if (current && result.id === id && result.namespace) {
        this.change({ ...current, namespace: result.namespace }, false);
      }
    } catch {
      // A deleted publication or an unavailable lookup must not break the inbox.
    } finally { this.lookups.delete(id); }
  }

  private debounceCount() {
    if (this.disposed || this.countTimer !== null) return;
    this.countTimer = setTimeout(() => {
      this.countTimer = null;
      void this.refreshCount();
    }, 250);
  }

  private refreshCount() {
    if (this.disposed) return Promise.resolve();
    if (this.counting || this.pageIncludedCount) {
      this.pendingCount = true;
      return this.counting ?? this.fetchingPage ?? Promise.resolve();
    }
    const task = this.request("?count_only=1").then((data) => {
      const { unread } = countResponse.parse(data);
      this.hasCount = true;
      this.publish({ unread });
    }).catch(() => {
      // Do not erase a known count on a transient network error.
    }).finally(() => {
      this.counting = null;
      if (this.pendingCount) { this.pendingCount = false; this.debounceCount(); }
    });
    this.counting = task;
    return task;
  }

  private refreshPage(withCount: boolean) {
    if (this.disposed || !this.inboxes || this.fetchingPage) return this.fetchingPage ?? Promise.resolve();
    const started = this.version;
    this.publish({ loading: !this.pageHasLoaded, error: null });
    this.pageIncludedCount = withCount && !this.counting;
    const includeCount = this.pageIncludedCount;
    const task = this.request(includeCount ? "" : "?rows_only=1").then((data) => {
      const result = z.object({ results: notificationRow.array().max(WINDOW), unread: z.number().int().nonnegative().optional() }).parse(data);
      let rows = result.results;
      for (const [id, change] of this.changes) {
        if (change.version > started) rows = merge(rows, change.row, change.insert);
        else this.changes.delete(id);
      }
      this.pageHasLoaded = true;
      this.hasCount ||= includeCount && result.unread !== undefined;
      this.publish({ rows, ...(includeCount && result.unread !== undefined ? { unread: result.unread } : {}) });
    }).catch((error: unknown) => {
      this.publish({ error: error instanceof Error ? error.message : "Não foi possível consultar as notificações." });
    }).finally(() => {
      this.fetchingPage = null;
      this.pageIncludedCount = false;
      this.publish({ loading: false });
      if (this.pendingCount) { this.pendingCount = false; this.debounceCount(); }
    });
    this.fetchingPage = task;
    return task;
  }

  async mark(id?: string) {
    const outstanding = this.view.rows.filter((row) => !row.read_at && (!id || row.id === id));
    this.publish({ error: null });
    try {
      const response = z.object({ read_at: timestamp }).parse(
        await this.request(id ? "/" + id : "/read-all", id ? "PATCH" : "POST"),
      );
      let marked = 0;
      for (const row of outstanding) {
        const current = this.view.rows.find((item) => item.id === row.id);
        if (current && !current.read_at) {
          this.change({ ...current, read_at: response.read_at }, false);
          marked++;
        }
      }
      if (marked) this.publish({ unread: Math.max(0, this.view.unread - marked) });
      this.debounceCount();
    } catch (error) {
      this.publish({ error: error instanceof Error ? error.message : "Não foi possível marcar como lida." });
    }
  }

  dispose() {
    this.disposed = true;
    if (this.snapshotTimer !== null) clearTimeout(this.snapshotTimer);
    if (this.countTimer !== null) clearTimeout(this.countTimer);
    this.listeners.clear();
    this.changes.clear();
    this.lookups.clear();
    this.observed.clear();
    this.view = emptyNotifications;
  }
}
