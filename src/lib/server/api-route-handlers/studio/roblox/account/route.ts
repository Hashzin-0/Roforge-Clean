import { NextRequest, NextResponse } from "next/server";
import { AssetError, adminAssetsDb, disconnectRoblox, robloxAccountStatus, robloxPublicOrigin } from "@/lib/server/studio-assets";
import { liveIdentity } from "@/lib/server/mcp-live";
import { checkRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

async function identity(request: NextRequest) {
  const value = await liveIdentity(request);
  return value ? value : null;
}

export async function GET(request: NextRequest) {
  const auth = await identity(request);
  if (!auth) return json({ error: "AUTH_REQUIRED" }, 401);
  try {
    return json(await robloxAccountStatus(adminAssetsDb(), auth.userId));
  } catch (error) {
    if (error instanceof AssetError) return json({ error: error.code, message: error.message }, 503);
    return json({ error: "ROBLOX_ACCOUNT_STATUS_FAILED" }, 500);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await identity(request);
  if (!auth) return json({ error: "AUTH_REQUIRED" }, 401);
  try {
    if (request.headers.get("origin") !== robloxPublicOrigin()) return json({ error: "ORIGIN_MISMATCH" }, 403);
  } catch {
    return json({ error: "OAUTH_UNCONFIGURED" }, 503);
  }
  if (!checkRateLimit("studio-roblox-disconnect:" + auth.userId, 5, 60_000).allowed)
    return json({ error: "RATE_LIMITED" }, 429);
  try {
    return json(await disconnectRoblox(adminAssetsDb(), auth.userId));
  } catch (error) {
    if (error instanceof AssetError) return json({ error: error.code, message: error.message }, 503);
    return json({ error: "ROBLOX_DISCONNECT_FAILED" }, 500);
  }
}

