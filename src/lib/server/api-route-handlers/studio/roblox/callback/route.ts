import {catalogTabHref} from "@/lib/catalog-tabs";
import { NextRequest, NextResponse } from "next/server";
import { adminAssetsDb, completeRobloxAuth, robloxPublicOrigin } from "@/lib/server/studio-assets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };

type Outcome = "connected" | "denied" | "error";
function result(outcome: Outcome) {
  try {
    const url = new URL(catalogTabHref("plugins"), robloxPublicOrigin());
    url.searchParams.set("roblox", outcome);
    return NextResponse.redirect(url, { headers });
  } catch {
    return NextResponse.json({ error: "ROBLOX_OAUTH_UNCONFIGURED" }, { status: 503, headers });
  }
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const code = request.nextUrl.searchParams.get("code") ?? "";
  if (request.nextUrl.searchParams.has("error")) return result("denied");
  if (!state || !code) return result("error");
  try {
    await completeRobloxAuth(adminAssetsDb(), code, state);
    return result("connected");
  } catch {
    return result("error");
  }
}

