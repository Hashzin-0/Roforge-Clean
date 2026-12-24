import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import { DEFAULT_GAMEPLAY_CAMERA, DEFAULT_SPATIAL3D } from "@/lib/ui/editor3d";
import { getRateLimitKey } from "./request-guard";
import { checkRateLimit } from "./rate-limit";

const headers = { "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" };
const namespaceVersions = ["v0", "v0.5", "v1", "v2", "v2.2", "v2.5", "v2.7", "v3", "v3.5"] as const;
const metadata = [
  { version: "v0", domain: "system", description: "Estado, instalação, auditoria, conversão, configurações e saúde." },
  { version: "v0.5", domain: "documentation", description: "Contratos, exemplos, documentação técnica e guias LLM." },
  { version: "v1", domain: "users", description: "Perfis, seguidores, preferências e notificações." },
  { version: "v2", domain: "engine2d", description: "Criação, operações em lote, validação e exportação de UI 2D." },
  { version: "v2.2", domain: "engine3d", description: "Editor3D: Parts, SurfaceGui, câmera e exportação 3D." },
  { version: "v2.5", domain: "game-editor", description: "EditorJogo: parâmetros dinâmicos dentro do jogo Roblox; em desenvolvimento, não executável." },
  { version: "v2.7", domain: "generation3d", description: "Geração3D de modelos; em breve, não executável." },
  { version: "v3", domain: "catalog", description: "Skills, agentes, MCPs, diretrizes, capacidades, APIs e Vaults." },
  { version: "v3.5", domain: "assets", description: "Assets Roblox, recursos comunitários de assets, autores, licenças, prévias, downloads e categorias." }
];
const docsIndex = [
  { slug: "architecture", title: "Visão geral e migração", path: "/api/v0.5/docs" },
  { slug: "engine/2d", title: "Engine 2D e criação por LLMs", path: "/api/v0.5/docs/engine/2d" },
  { slug: "engine/3d", title: "Engine 3D, Parts e câmera", path: "/api/v0.5/docs/engine/3d" },
  { slug: "examples", title: "Exemplos de payloads", path: "/api/v0.5/docs/examples" },
  { slug: "schemas", title: "Descoberta de contratos", path: "/api/v0.5/docs/schemas" },
  { slug: "roblox", title: "Fontes Roblox Studio", path: "/api/v0.5/docs/roblox" },
  { slug: "llms.txt", title: "Orientação breve para LLMs", path: "/api/v0.5/docs/llms.txt" },
  { slug: "llms-full.txt", title: "Orientação completa para LLMs", path: "/api/v0.5/docs/llms-full.txt" },
  { slug: "changelog", title: "Histórico da API", path: "/api/v0.5/docs/changelog" },
  ...namespaceVersions.map(version => ({
    slug: "openapi/" + version, title: "OpenAPI " + version, path: "/api/v0.5/docs/openapi/" + version
  }))
];
function limited(request: NextRequest) {
  const rate = checkRateLimit("docs:" + getRateLimitKey(request), 120, 60_000);
  return rate.allowed ? null : NextResponse.json({ error: { code: "RATE_LIMITED" } }, {
    status: 429, headers: { ...headers, "Retry-After": String(Math.ceil((rate.resetAt - Date.now()) / 1000)) }
  });
}
function json(data: unknown) { return NextResponse.json({ data }, { headers }); }
function raw(value: string, contentType = "text/plain; charset=utf-8") {
  return new NextResponse(value, { headers: { ...headers, "Content-Type": contentType } });
}
export function docsHome(request: NextRequest) {
  const denied = limited(request);
  return denied ?? json({ namespaces: metadata, documentation: docsIndex });
}
export function docsSearch(request: NextRequest) {
  const denied = limited(request);
  if (denied) return denied;
  const q = request.nextUrl.searchParams.get("q") ?? "";
  if (q.length > 100) return NextResponse.json({ error: { code: "INVALID_QUERY" } }, { status: 400 });
  const filtered = docsIndex.filter(item => [item.slug, item.title].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
  return json({ results: filtered, count: filtered.length });
}
export function docsSchema(request: NextRequest) {
  const denied = limited(request);
  return denied ?? json({
    document: { version: "1.0", root: "ScreenGui", source: "/api/v0.5/docs/openapi/v0.5#/components/schemas/UiDocument" },
    engineOperations: { source: "/api/v0.5/docs/openapi/v2", endpoint: "/api/v2/ui/operations" },
    engine3dOperations: { source: "/api/v0.5/docs/openapi/v2.2", endpoint: "/api/v2.2/ui/operations" },
    gameEditor: { source: "/api/v0.5/docs/openapi/v2.5", endpoint: "/api/v2.5/game-editor", availability: "development" },
    generation3d: { source: "/api/v0.5/docs/openapi/v2.7", endpoint: "/api/v2.7/generate-3d", availability: "soon" },
    capabilities: { source: "/api/v0.5/docs/openapi/v0" }
  });
}
export function docsExamples(request: NextRequest) {
  const denied = limited(request);
  return denied ?? json({
    create2d: { method: "POST", url: "/api/v2/ui/create", body: { name: "Inventory" } },
    create3d: { method: "POST", url: "/api/v2.2/ui/create", body: { name: "Hologram" } },
    operations2d: { method: "POST", url: "/api/v2/ui/operations", body: {
      document: createDefaultDocument(), operations: [
        { op: "addNode", parentId: "screen-root", id: "inventory-panel", className: "Frame", name: "InventoryPanel" },
        { op: "setProperty", nodeId: "inventory-panel", property: "Size",
          value: { type: "UDim2", x: { scale: 0.5, offset: 0 }, y: { scale: 0.7, offset: 0 } } }
      ] } },
    gameEditor: { method: "POST", url: "/api/v2.5/game-editor", availability: "development", executable: false },
    generation3d: { method: "POST", url: "/api/v2.7/generate-3d", availability: "soon", executable: false },
    spatial: { spatial3d: DEFAULT_SPATIAL3D, camera: DEFAULT_GAMEPLAY_CAMERA },
    export: { method: "POST", url: "/api/v2.2/ui/export",
      body: { document: { ...createDefaultDocument(), spatial3d: DEFAULT_SPATIAL3D }, format: "rbxmx", mode: "static" } }
  });
}
export function docsRoblox(request: NextRequest) {
  const denied = limited(request);
  return denied ?? json({ references: [
    { title: "Roblox UI", url: "https://create.roblox.com/docs/ui" },
    { title: "SurfaceGui", url: "https://create.roblox.com/docs/reference/engine/classes/SurfaceGui" },
    { title: "BillboardGui", url: "https://create.roblox.com/docs/reference/engine/classes/BillboardGui" },
    { title: "CFrame", url: "https://create.roblox.com/docs/reference/engine/datatypes/CFrame" },
    { title: "TweenService", url: "https://create.roblox.com/docs/reference/engine/classes/TweenService" }
  ], note: "A prévia web não substitui a verificação no Roblox Studio." });
}
export function docsOpenapiIndex(request: NextRequest) {
  const denied = limited(request);
  return denied ?? json({ versions: [...namespaceVersions],
    base: "/api/v0.5/docs/openapi/{version}" });
}
export async function docsOpenapi(request: NextRequest, version: string) {
  const denied = limited(request);
  if (denied) return denied;
  let file: string;
  if (namespaceVersions.some(item => item === version)) file = "docs/api/" + version + ".yaml";
  else return NextResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
  return raw(await readFile(join(process.cwd(), file), "utf8"), "application/yaml; charset=utf-8");
}
export async function docsMarkdown(request: NextRequest, section: "2d" | "3d" | "changelog" | "full" | "short") {
  const denied = limited(request);
  if (denied) return denied;
  const file = section === "2d" ? "engine-2d.md" : section === "3d" ? "engine-3d.md" :
    section === "changelog" ? "changelog.md" : section === "full" ? "llms-full.txt" : "llms.txt";
  return raw(await readFile(join(process.cwd(), "docs/api", file), "utf8"),
    section === "2d" || section === "3d" || section === "changelog" ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8");
}
