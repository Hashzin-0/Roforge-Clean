import { NextRequest, NextResponse } from "next/server";
import { AssetError, adminAssetsDb, createRobloxAuthorizeUrl, robloxPublicOrigin } from "@/lib/server/studio-assets";
import { liveIdentity } from "@/lib/server/mcp-live";
import { checkRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

export async function POST(request: NextRequest) {
  const identity = await liveIdentity(request);
  if (!identity) return json({ error: "AUTH_REQUIRED" }, 401);
  if (!checkRateLimit("studio-roblox-oauth:" + identity.userId, 5, 60_000).allowed)
    return json({ error: "RATE_LIMITED" }, 429);

  try {
    const origin = request.headers.get("origin");
    if (origin !== robloxPublicOrigin()) return json({ error: "ORIGIN_MISMATCH" }, 403);
    const authorizationUrl = await createRobloxAuthorizeUrl(adminAssetsDb(), identity.userId);
    return json({ authorization_url: authorizationUrl, expires_in_seconds: 600 });
  } catch (error) {
    if (error instanceof AssetError) {
      const status = error.code === "OAUTH_UNCONFIGURED" || error.code === "STUDIO_STORAGE_UNCONFIGURED" ? 503 : 400;
      return json({ error: error.code, message: error.message }, status);
    }
    return json({ error: "ROBLOX_OAUTH_START_FAILED" }, 500);
  }
}

