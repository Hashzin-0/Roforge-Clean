import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./api-route-handlers/studio/connect/route";
import { studioLabel } from "./studio-inbox";

const rpc = vi.fn(async () => ({ error: null }));
const auth = vi.fn();
const eq = vi.fn().mockReturnThis();
vi.mock("./mcp-live", () => ({ liveIdentity: () => auth() }));
vi.mock("./studio-assets", () => ({
  robloxPublicOrigin: () => "https://example.org",
  adminAssetsDb: () => ({
    rpc,
    from: (table: string) => ({
      select: vi.fn().mockReturnThis(), eq, is: vi.fn().mockReturnThis(),
      gt: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
      limit: async () => ({ data: [] }),
      maybeSingle: async () => ({ data: table === "studio_roblox_accounts"
        ? { roblox_user_id: "42" } : { studio_name: studioLabel("42") } })
    })
  })
}));
const origin = "https://example.org";
const url = origin + "/api/studio/connect";
const approve = () => POST(new NextRequest(url, { method: "POST", headers: { origin },
  body: JSON.stringify({ request_id: "147ffe46-bf90-4da1-9fd8-495ea7636bd5" }) }));
beforeEach(() => {
  vi.clearAllMocks();
  auth.mockReturnValue({ userId: "owner" });
  vi.stubEnv("SUPABASE_SECRET_KEY", "test");
});
it("requires a browser session", async () => {
  auth.mockReturnValue(null);
  expect((await GET(new NextRequest(url + "?pending=1"))).status).toBe(401);
  expect((await approve()).status).toBe(401);
});
it("routes using the authenticated owner's linked id, ignoring supplied ids", async () => {
  const result = await GET(new NextRequest(url + "?pending=1&roblox_id=7"));
  expect(eq).toHaveBeenCalledWith("owner_id", "owner");
  expect(eq).toHaveBeenCalledWith("studio_name", studioLabel("42"));
  expect((await result.json()).topic).toMatch(/^studio-inbox:[a-f0-9]{64}$/);
  expect(rpc).not.toHaveBeenCalled();
});
it("rejects a different Roblox link at approval", async () => {
  eq.mockReturnValueOnce({ maybeSingle: async () => ({ data: { studio_name: studioLabel("7") } }) });
  expect((await approve()).status).toBe(403);
  expect(rpc).not.toHaveBeenCalled();
});
it("only approves on explicit POST", async () => {
  expect((await approve()).status).toBe(200);
  expect(rpc).toHaveBeenCalledOnce();
});
