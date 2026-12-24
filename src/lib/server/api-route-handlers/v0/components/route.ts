import { NextRequest, NextResponse } from "next/server";
import { components } from "@/lib/registry/components";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getRateLimitKey } from "@/lib/server/request-guard";

export function GET(request: NextRequest) {
  const key = getRateLimitKey(request);
  const rate = checkRateLimit(`catalog:${key}`, 90, 60_000);
  if (!rate.allowed) {
    const retryAfter = String(Math.ceil((rate.resetAt - Date.now()) / 1000));
    return NextResponse.json({ error: { code: "RATE_LIMITED", message: "Limite de consultas excedido." } }, {
      status: 429, headers: { "Retry-After": retryAfter }
    });
  }

  
  const category = request.nextUrl.searchParams.get("category");
  const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
  if ((category && category.length > 40) || rawQuery.length > 80) {
    return NextResponse.json({ error: { code: "INVALID_QUERY", message: "Filtros excedem os limites permitidos." } }, { status: 400 });
  }
  const allowedCategories = new Set(components.map(item => item.category));
  if (category && !allowedCategories.has(category as typeof components[number]["category"])) {
    return NextResponse.json({ error: { code: "INVALID_CATEGORY" } }, { status: 400 });
  }
  const query = rawQuery.trim().toLowerCase();
  const filtered = components.filter(item =>
    (!category || item.category === category) &&
    (!query || item.className.toLowerCase().includes(query) || item.description.toLowerCase().includes(query))
  );
  return NextResponse.json({ data: filtered, meta: { count: filtered.length, catalogStatus: "initial-curated-subset" } }, {
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }
  });
}
