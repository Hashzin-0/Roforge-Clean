import { NextRequest, NextResponse } from "next/server";
import { dynamicRouteModules, staticRouteModules } from "@/lib/server/api-router/registry.generated";

// A single physical API entrypoint; authentication, validation and throttling
// stay in each original, domain-specific route handler.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Context = { params: Promise<{ path: string[] }> };
type Params = Record<string, string | string[] | undefined>;
type Handler = (request: NextRequest, context: { params: Promise<Params> }) => Response | Promise<Response>;
type Loader = () => Promise<Record<string, unknown>>;
const methods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;
const staticModules = staticRouteModules as unknown as Record<string, Loader>;
const dynamicModules = dynamicRouteModules as unknown as ReadonlyArray<{ path: string; load: Loader }>;

function match(template: string, segments: string[]): Params | null {
  const parts = template.split("/");
  const params: Params = {};
  let cursor = 0;
  for (const part of parts) {
    if (part.startsWith("[[...") && part.endsWith("]]")) {
      params[part.slice(5, -2)] = segments.slice(cursor);
      cursor = segments.length;
      continue;
    }
    if (part.startsWith("[...") && part.endsWith("]")) {
      if (cursor >= segments.length) return null;
      params[part.slice(4, -1)] = segments.slice(cursor);
      cursor = segments.length;
      continue;
    }
    if (part.startsWith("[") && part.endsWith("]")) {
      if (cursor >= segments.length) return null;
      params[part.slice(1, -1)] = segments[cursor++];
      continue;
    }
    if (segments[cursor++] !== part) return null;
  }
  return cursor === segments.length ? params : null;
}

async function dispatch(request: NextRequest, { params }: Context): Promise<Response> {
  const segments = (await params).path;
  const path = segments.join("/");
  let load: Loader | undefined = Object.prototype.hasOwnProperty.call(staticModules, path)
    ? staticModules[path] : undefined;
  let extracted: Params = {};
  let template = path;
  if (!load) {
    for (const candidate of dynamicModules) {
      const result = match(candidate.path, segments);
      if (result !== null) {
        load = candidate.load;
        extracted = result;
        template = candidate.path;
        break;
      }
    }
  }
  if (!load) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  try {
    const handlerModule = await load();
    const available: string[] = methods.filter(method => typeof handlerModule[method] === "function");
    if (typeof handlerModule.GET === "function" && !available.includes("HEAD")) available.push("HEAD");
    if (!available.includes("OPTIONS")) available.push("OPTIONS");
    const allow = available.join(", ");
    if (request.method === "OPTIONS" && typeof handlerModule.OPTIONS !== "function") {
      return new Response(null, { status: 204, headers: { Allow: allow } });
    }
    const method = request.method === "HEAD" && typeof handlerModule.HEAD !== "function" ? "GET" : request.method;
    const selected = handlerModule[method];
    if (typeof selected !== "function") {
      return NextResponse.json({ error: "METHOD_NOT_ALLOWED" }, { status: 405, headers: { Allow: allow } });
    }
    const result = await (selected as Handler)(request, { params: Promise.resolve(extracted) });
    if (request.method === "HEAD") return new Response(null, { status: result.status, headers: result.headers });
    return result;
  } catch (error) {
    console.error(JSON.stringify({ event: "api_dispatch_error", route: template, method: request.method,
      errorType: error instanceof Error ? error.name : "UnknownError" }));
    return NextResponse.json({ error: "INTERNAL_SERVER_ERROR" }, { status: 500 });
  }
}

export const GET = dispatch;
export const HEAD = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
