import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";
import { LIVE_MODEL, LIVE_VOICE, LIVE_WS_ENDPOINT } from "@/lib/voice/live-config";
import { checkRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const issued = z.object({ name: z.string().min(10).max(4096) });

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
    ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    return url.host.toLowerCase() === host.toLowerCase()
      && (url.protocol === "https:" || (url.protocol === "http:" && ["localhost","127.0.0.1"].includes(url.hostname)));
  } catch { return false; }
}

const noStore = { "Cache-Control":"no-store, private, max-age=0", "X-Content-Type-Options":"nosniff" };
function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers:noStore });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail("ORIGIN_NOT_ALLOWED", 403);
  const bearer = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]{20,4096})$/i)?.[1];
  if (!bearer) return fail("UNAUTHORIZED", 401);
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  });
  const {data:{user},error} = await supabase.auth.getUser(bearer);
  if (error || !user) return fail("UNAUTHORIZED", 401);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail("VOICE_NOT_CONFIGURED", 503);

  const now = Date.now();
  // Reuse the application's existing bounded, per-instance limiter.
  const limit = checkRateLimit("voice-token:" + user.id, 5, 60_000);
  if (!limit.allowed) return NextResponse.json({error:"RATE_LIMITED"}, {
    status:429,headers:{...noStore,"Retry-After":String(Math.ceil((limit.resetAt - now)/1000))}
  });
  try {
    const expiresAt = new Date(now + 30 * 60000).toISOString();
    const result = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
      method:"POST",
      headers:{"x-goog-api-key":apiKey,"Content-Type":"application/json"},
      body:JSON.stringify({
        uses:1, expireTime:expiresAt, newSessionExpireTime:new Date(now + 60000).toISOString()
      }),
      cache:"no-store",
      signal:AbortSignal.timeout(12000)
    });
    if (!result.ok) {
      console.error(JSON.stringify({event:"gemini_live_token_failed",status:result.status}));
      return fail("VOICE_PROVIDER_UNAVAILABLE", 502);
    }
    const parsed = issued.safeParse(await result.json());
    if (!parsed.success) return fail("VOICE_PROVIDER_INVALID_RESPONSE", 502);
    return NextResponse.json({
      token:parsed.data.name, model:"models/" + LIVE_MODEL,
      voice:LIVE_VOICE, wsBaseUrl:LIVE_WS_ENDPOINT, expiresAt
    }, {headers:noStore});
  } catch (error) {
    console.error(JSON.stringify({event:"gemini_live_token_exception",kind:error instanceof Error?error.name:"Unknown"}));
    return fail("VOICE_PROVIDER_UNAVAILABLE", 502);
  }
}
