import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/auth/error", request.url));

  const cookieStore = await cookies();
  const next = request.nextUrl.searchParams.get("next");
  const safeNext = next && /^\/discord\/conectar\?ticket=[A-Za-z0-9_-]{43}$/.test(next) ? next : next && /^\/studio\/connect\?request=[0-9a-f-]{36}$/i.test(next) ? next : next==="/equipe"?"/equipe":next?.startsWith("/oauth/consent?authorization_id=") &&
    !next.includes("//") ? next : "/engine?tab=interfaces";
  const response = NextResponse.redirect(new URL(safeNext, request.url));
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(changes) {
        changes.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/auth/error", request.url));
  return response;
}
