import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { liveIdentity } from "@/lib/server/mcp-live";
import { adminAssetsDb, robloxPublicOrigin } from "@/lib/server/studio-assets";
import { checkRateLimit } from "@/lib/server/rate-limit";

const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});
export async function GET(request: NextRequest) {
  const identity = await liveIdentity(request);
  if (!identity) return json({ error: "AUTH_REQUIRED" }, 401);
  if (!checkRateLimit("studio-connections:" + identity.userId, 30, 60000).allowed) return json({ error: "RATE_LIMITED" }, 429);
  try {
    const { data, error } = await adminAssetsDb().from("studio_sessions")
      .select("id,studio_name,last_seen_at,created_at").eq("owner_id", identity.userId)
      .eq("enabled", true).order("last_seen_at", { ascending: false }).limit(30);
    if (error) throw error;
    return json({ sessions: (data ?? []).map(row => ({ ...row,
      online: Date.now() - Date.parse(row.last_seen_at) < 60000 })) });
  } catch { return json({ error: "STUDIO_CONNECTIONS_UNAVAILABLE" }, 503); }
}
export async function DELETE(request: NextRequest) {
  const identity = await liveIdentity(request);
  if (!identity) return json({ error: "AUTH_REQUIRED" }, 401);
  try {
    if (request.headers.get("origin") !== robloxPublicOrigin()) return json({ error: "ORIGIN_MISMATCH" }, 403);
    const id = z.string().uuid().safeParse(request.nextUrl.searchParams.get("id"));
    if (!id.success) return json({ error: "INVALID_SESSION" }, 400);
    if (!checkRateLimit("studio-revoke:" + identity.userId, 5, 60000).allowed) return json({ error: "RATE_LIMITED" }, 429);
    const db = adminAssetsDb();
    const { data: session, error: lookupError } = await db.from("studio_sessions")
      .select("id,project_id").eq("id", id.data).eq("owner_id", identity.userId).eq("enabled", true).maybeSingle();
    if (lookupError) throw lookupError;
    if (!session) return json({ error: "SESSION_NOT_FOUND" }, 404);
    if (session.project_id) {
      const { error } = await db.rpc("end_studio_live", { p_owner_id: identity.userId, p_session_id: session.id });
      if (error) throw error;
    }
    const { error } = await db.from("studio_sessions").update({ enabled: false })
      .eq("id", session.id).eq("owner_id", identity.userId);
    if (error) throw error;
    return json({ disconnected: true });
  } catch { return json({ error: "STUDIO_DISCONNECT_FAILED" }, 503); }
}
