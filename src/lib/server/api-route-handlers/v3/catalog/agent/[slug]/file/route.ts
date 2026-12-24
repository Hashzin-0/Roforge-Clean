import type { NextRequest } from "next/server";
import { getCuratedAgentMarkdown } from "@/lib/catalog";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getRateLimitKey } from "@/lib/server/request-guard";

export async function GET(request: NextRequest, {params}: {params: Promise<{slug: string}>}) {
  const headers = {"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"};
  const rate = checkRateLimit("agent-markdown:" + getRateLimitKey(request), 40, 60000);
  if (!rate.allowed) {
    return new Response("Limite de downloads excedido.", {
      status: 429, headers: {...headers, "Retry-After": String(Math.ceil((rate.resetAt - Date.now()) / 1000))},
    });
  }
  const {slug} = await params;
  if (slug.length > 140 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return new Response("Arquivo não encontrado.", {status: 404, headers});
  }
  const markdown = await getCuratedAgentMarkdown(slug);
  if (markdown === null) return new Response("Arquivo não encontrado.", {status: 404, headers});
  return new Response(markdown, {headers: {
    ...headers, "Content-Type": "text/markdown; charset=utf-8",
    "Content-Disposition": 'attachment; filename="AGENT.md"',
  }});
}
