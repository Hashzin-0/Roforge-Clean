import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyNotifications, NotificationStore, type NotificationRow } from "./notification-store";

const id = (n: number) => "11111111-1111-4111-8111-" + n.toString().padStart(12, "0");
const created_at = "2026-12-28T20:00:00+00:00", read_at = "2026-12-28T20:33:00+00:00";
const row = (n: number, overrides: Partial<NotificationRow> = {}): NotificationRow => ({
  id: id(n), title: "Mudança " + n, kind: "new_publication", body: "Novidade",
  submission_id: null, target_url: null, created_at, read_at: null, ...overrides,
});
const drain = () => vi.advanceTimersByTimeAsync(0);

describe("shared private notification state", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("seeds bell and inbox once, and never polls while idle", async () => {
    const request = vi.fn(async () => ({ results: [row(1)], unread: 1 }));
    const store = new NotificationStore(request);
    const bell = vi.fn(), inbox = vi.fn();
    store.subscribe(bell, false);
    store.subscribe(inbox, true);
    store.scheduleSnapshot();
    await drain();
    expect(request.mock.calls).toEqual([[""]]);
    expect(store.snapshot().unread).toBe(1);
    expect(store.snapshot().rows.map((n) => n.id)).toEqual([id(1)]);
    expect(bell).toHaveBeenCalled();
    expect(inbox).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(120000);
    expect(request).toHaveBeenCalledTimes(1);
    store.dispose();
  });

  it("only reads the count while closed and uses a rows-only read on first open", async () => {
    const request = vi.fn(async (suffix: string) => suffix === "?count_only=1"
      ? { unread: 8 } : { results: [row(1)] });
    const store = new NotificationStore(request);
    store.subscribe(() => {}, false);
    store.scheduleSnapshot();
    await drain();
    expect(store.snapshot().rows).toHaveLength(0);
    const close = store.subscribe(() => {}, true);
    await drain();
    expect(request.mock.calls).toEqual([["?count_only=1"], ["?rows_only=1"]]);
    close();
    store.ingest(row(2), true);
    store.subscribe(() => {}, true);
    expect(store.snapshot().rows.map((n) => n.id)).toEqual([id(2), id(1)]);
    await vi.advanceTimersByTimeAsync(251);
    expect(request.mock.calls.at(-1)).toEqual(["?count_only=1"]);
    expect(request).toHaveBeenCalledTimes(3);
    store.dispose();
  });

  it("merges inserts/reads into the inbox, coalesces exact counts and does not duplicate rows", async () => {
    const request = vi.fn(async (suffix: string) => suffix === "?count_only=1"
      ? { unread: 2 } : { results: [row(1), row(2)], unread: 2 });
    const store = new NotificationStore(request);
    store.subscribe(() => {}, true);
    store.scheduleSnapshot();
    await drain();
    const unchanged = store.snapshot().rows.find((n) => n.id === id(2));
    store.ingest(row(3), true);
    store.ingest(row(3), true);
    store.ingest(row(1, { read_at }), false);
    expect(store.snapshot().rows.map((n) => n.id)).toEqual([id(3), id(2), id(1)]);
    expect(store.snapshot().rows[1]).toBe(unchanged);
    expect(store.snapshot().rows[2].read_at).toBe(read_at);
    await vi.advanceTimersByTimeAsync(251);
    expect(request.mock.calls).toEqual([[""], ["?count_only=1"]]);
    store.dispose();
  });

  it("preserves live and local reads during an in-flight inbox snapshot", async () => {
    let resolvePage!: (value: unknown) => void;
    const request = vi.fn(async (suffix: string) => suffix === ""
      ? new Promise((resolve) => { resolvePage = resolve; })
      : { unread: 2 });
    const store = new NotificationStore(request);
    store.subscribe(() => {}, true);
    store.scheduleSnapshot();
    await drain();
    store.ingest(row(1, { read_at }), false);
    store.ingest(row(2), true);
    resolvePage({ results: [row(1)], unread: 1 });
    await drain();
    expect(store.snapshot().rows.map((n) => [n.id, n.read_at])).toEqual([[id(2), null], [id(1), read_at]]);
    store.dispose();
  });

  it("patches the one read mutation using the server acknowledgement", async () => {
    const request = vi.fn(async (suffix: string, method?: string) =>
      method === "PATCH" ? { read: true, read_at } : { results: [row(1)], unread: 1 });
    const store = new NotificationStore(request);
    store.subscribe(() => {}, true);
    store.scheduleSnapshot();
    await drain();
    await store.mark(id(1));
    expect(store.snapshot().unread).toBe(0);
    expect(store.snapshot().rows[0].read_at).toBe(read_at);
    expect(request.mock.calls).toEqual([[""], ["/" + id(1), "PATCH"]]);
    store.dispose();
  });

  it("leaves no state after logout even if the old request resolves late", async () => {
    let resolvePage!: (value: unknown) => void;
    const store = new NotificationStore(async () => new Promise((resolve) => { resolvePage = resolve; }));
    const old = vi.fn();
    store.subscribe(old, true);
    store.scheduleSnapshot();
    await drain();
    old.mockClear();
    store.dispose();
    resolvePage({ results: [row(1)], unread: 1 });
    await drain();
    expect(old).not.toHaveBeenCalled();
    expect(store.snapshot()).toBe(emptyNotifications);
  });
});
