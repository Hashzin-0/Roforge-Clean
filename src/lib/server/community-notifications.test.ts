import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  calls: [] as Array<{ table: string; filters: [string, unknown][]; counted: boolean; action: string }>,
  actor: null as string | null,
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: state.actor ? { id: state.actor } : null }, error: null }) },
    from(table: string) {
      const call = { table, filters: [] as [string, unknown][], counted: false, action: "select" };
      const query = {
        select(_columns: string, opts?: { count?: string }) { call.counted = opts?.count === "exact"; return query; },
        eq(key: string, value: unknown) { call.filters.push([key, value]); return query; },
        is(key: string, value: unknown) { call.filters.push([key, value]); return query; },
        order() { return query; },
        limit() { return query; },
        in() { return query; },
        update() { call.action = "update"; return query; },
        async maybeSingle() { state.calls.push(call); return { data: { id: entryId, read_at: stamp }, error: null }; },
        then(resolve: (data: unknown) => void) {
          state.calls.push(call);
          const own = call.filters.some(([key, value]) => key === "recipient_id" && value === state.actor);
          const correctId = call.filters.every(([key, value]) => key !== "id" || value === entryId);
          return Promise.resolve({
            data: table === "community_submissions" ? [{ id: submission, kind: "asset" }] :
              own && correctId && !call.counted ? [{ id: entryId, submission_id: submission, read_at: null, title: "Privada" }] : [],
            count: call.counted && own ? 3 : null, error: null,
          }).then(resolve);
        },
      };
      return query;
    }
  }),
}));
vi.mock("@/lib/capabilities/publication-audit", () => ({ auditPublication: vi.fn(), reviewDisposition: vi.fn() }));
vi.mock("./security-access", () => ({ restrictWrite: async () => null, restrictPublication: async () => null }));

import { handleCommunitySocial } from "./community-social-api";

const entryId = "00000000-0000-4000-8000-000000000001";
const submission = "00000000-0000-4000-8000-000000000002";
const account = "00000000-0000-4000-8000-000000000003";
const stamp = "2026-12-28T20:00:00+00:00";

async function call(suffix = "", id?: string, method = "GET") {
  const req = new NextRequest("https://roforge.test/api/v1/community/notifications" +
    (id ? "/" + id : "") + suffix, { method, headers: { authorization: "Bearer fixture-token" } });
  return handleCommunitySocial(req, "v1", id ? ["notifications", id] : ["notifications"]);
}

describe("notification read projections", () => {
  beforeEach(() => {
    state.actor = account;
    state.calls.length = 0;
    vi.stubEnv("SUPABASE_SECRET_KEY", "isolated-fixture-value");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("uses a single scoped head count for the bell, without fetching messages", async () => {
    const result = await call("?count_only=1");
    expect(result?.headers.get("cache-control")).toBe("no-store");
    expect(await result?.json()).toEqual({ results: [], unread: 3 });
    expect(state.calls).toEqual([{
      table: "community_notifications", filters: [["recipient_id", account], ["read_at", null]],
      counted: true, action: "select",
    }]);
  });

  it("does not recount when loading message rows separately", async () => {
    const result = await call("?rows_only=1");
    expect(await result?.json()).toEqual({results:[{id:entryId,submission_id:submission,read_at:null,title:"Privada",namespace:"v3.5"}]});
    expect(state.calls.map((c) => [c.table,c.counted])).toEqual([
      ["community_notifications", false], ["community_submissions", false],
    ]);
  });

  it("looks up only the requested scoped row and cannot hydrate another notification ID", async () => {
    expect((await call("", "00000000-0000-4000-8000-000000000099"))?.status).toBe(404);
    expect(state.calls[0].filters).toEqual([
      ["recipient_id", account], ["id","00000000-0000-4000-8000-000000000099"],
    ]);
    const result = await call("", entryId);
    expect((await result?.json()).result.namespace).toBe("v3.5");
    expect(state.calls.every((c)=>!c.counted)).toBe(true);
  });

  it("requires authentication for reads and acknowledges only the changed row on mark", async () => {
    state.actor = null;
    expect((await call("?count_only=1"))?.status).toBe(401);
    expect(state.calls).toEqual([]);
    state.actor = account;
    const result = await call("", entryId, "PATCH");
    expect(await result?.json()).toEqual({ read:true, read_at:stamp });
    expect(state.calls).toEqual([{
      table:"community_notifications",action:"update",counted:false,filters:[["id",entryId],["recipient_id",account]],
    }]);
  });
});
