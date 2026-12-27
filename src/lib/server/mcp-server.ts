import {makeMcpReference,MCP_TOOLS_RESOURCE} from "./mcp-reference";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { auditCapabilityWithAntivirus } from "@/lib/capabilities/antivirus";
import { STUDIO_MCP_TOOLS, studioToolDefinitions, callStudioTool } from "./studio-bridge";
import { DOOM_TOOL_NAMES, doomToolDefinitions, callDoomTool } from "./doom-vault-tools";
import {getJailbreakBySlug,getJailbreakIndex} from "@/lib/jailbreaks";
import { liveToolDefinitions, LIVE_TOOL_NAMES, callLiveTool, liveIdentity } from "./mcp-live";
import { communityToolDefinitions, COMMUNITY_TOOL_NAMES, COMMUNITY_WRITE_TOOLS, callCommunityTool } from "./community-mcp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getCatalogEntry, getCatalogFile, getCatalogIndex, ROFORGE_API_SLUG, roforgeApiMatchesEndpoint, type CatalogKind } from "@/lib/catalog";
import { fetchAssetChunk } from "./asset-fetch";
import { assetDownloadInfo } from "../asset-download-info";
import { getAssetEntry, getAssetIndex } from "@/lib/resource-catalog";
import {handleWishlist} from "@/lib/server/resource-wishlist-api";
import {enginePreview} from "@/lib/resource-lifecycle";
import { engineCreate, engineDiscovery, engineExport, engineInspect, engineOperations, engineValidate } from "./engine-api";
import {engineConvert} from "./ui-conversion-api";
import { checkRateLimit } from "./rate-limit";
import { getRateLimitKey, readBoundedJson } from "./request-guard";

const version = "2025-11-25";
const supportedVersions = new Set(["2025-03-26", "2025-06-18", "2025-11-25"]);
const responseHeaders = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Vary": "Origin" };
const MAX_BODY_BYTES = 2_000_000;
const MAX_RESULT_CHARS = 750_000;
type Id = string | number | null;
type JsonObject = Record<string, unknown>;
type ToolOutput = { content: Array<{ type: "text"; text: string }>; isError?: boolean; structuredContent?: JsonObject };

const AuditInput = z.object({
  files: z.array(z.object({
    path: z.string().min(1).max(300),
    content: z.string().max(2_000_000),
    encoding: z.literal("base64").optional(),
    mediaType: z.string().max(100).optional()
  }).strict()).min(1).max(80)
}).strict();

async function auditTool(request: NextRequest, input: unknown): Promise<ToolOutput> {
  const parsed = AuditInput.safeParse(input);
  if (!parsed.success || Buffer.byteLength(JSON.stringify(input), "utf8") > 8_000_000) return toolText({ error: "INVALID_INPUT" }, true);
  const rate = checkRateLimit("capability-audit:" + getRateLimitKey(request), 10, 60_000);
  if (!rate.allowed) return toolText({ error: "RATE_LIMITED" }, true);
  try { return toolText(await auditCapabilityWithAntivirus(parsed.data.files)); }
  catch { return toolText({ error: "UNINSPECTABLE_INPUT" }, true); }
}

const capabilities = {
  "security.audit": { path: "/api/v0/capabilities/audit", method: "POST", description: "Auditar arquivos sem executar ou publicar conteúdo.", input: "{files:[{path,content,encoding?,mediaType?}]}" },
  "ui.convert.2d": { path:"/api/v2/ui/convert",method:"POST",description:"Converter interface 2D em painel 3D com proporções mantidas.",input:"{document,target,viewport?,spatial3d?}" },
  "ui.convert.3d": { path:"/api/v2.2/ui/convert",method:"POST",description:"Converter interface espacial 3D em ScreenGui 2D; flattenParts opcional.",input:"{document,target,viewport?,flattenParts?}" },
  "ui.style.2d": { path:"/api/v2/ui/transfer-style",method:"POST",description:"Portar somente estilo da interface fonte ao destino sem mudar layout ou motion.",input:"{source,destination,mapping?,strict?,includeDecorators?}" },
  "ui.style.3d": { path:"/api/v2.2/ui/transfer-style",method:"POST",description:"Portar aparência entre interfaces com componentes 3D sem mudar geometria.",input:"{source,destination,mapping?,strict?,includeDecorators?}" },
  "ui.motion-transfer.2d": { path:"/api/v2/ui/transfer-motion",method:"POST",description:"Transferir somente animações de X para Y preservando estilo e funcionalidade.",input:"{source,destination,mapping?,strict?,mode?}" },
  "ui.motion-transfer.3d": { path:"/api/v2.2/ui/transfer-motion",method:"POST",description:"Portar motion entre 2D e 3D sem interferir no estilo.",input:"{source,destination,mapping?,strict?,mode?}" },
  "ui.create.2d": { path: "/api/v2/ui/create", method: "POST", description: "Criar documento ScreenGui 2D (stateless).", input: "{name?,document?,root?,motion?,responsive?,interactions?,tokens?}" },
  "ui.create.3d": { path: "/api/v2.2/ui/create", method: "POST", description: "Criar painel espacial SurfaceGui 3D (stateless).", input: "{name?,document?,root?,spatial3d?,spatialParts?,gameplayCamera?}" },
  "ui.edit.2d": { path: "/api/v2/ui/operations", method: "POST", description: "Aplicar lote atômico de operações 2D.", input: "{document,operations:[...],dryRun?}" },
  "ui.edit.3d": { path: "/api/v2.2/ui/operations", method: "POST", description: "Aplicar operações 3D, Parts, câmera e motion.", input: "{document,operations:[...],dryRun?}" },
  "ui.validate.2d": { path: "/api/v2/ui/validate", method: "POST", description: "Validar documento 2D sem executar Roblox.", input: "{document}" },
  "ui.validate.3d": { path: "/api/v2.2/ui/validate", method: "POST", description: "Validar documento espacial 3D sem executar Roblox.", input: "{document}" },
  "ui.test.2d": { path: "/api/v2/ui/test", method: "POST", description: "Teste estático, não Roblox runtime.", input: "{document}" },
  "ui.test.3d": { path: "/api/v2.2/ui/test", method: "POST", description: "Teste estático de UI espacial, não Roblox runtime.", input: "{document}" },
  "ui.export.2d": { path: "/api/v2/ui/export", method: "POST", description: "Exportar JSON/Luau/RBXMX/manifest (com limite de resposta MCP).", input: "{document,format?:'json'|'luau'|'rbxmx'|'manifest',mode?:'static'|'scripted'}" },
  "ui.export.3d": { path: "/api/v2.2/ui/export", method: "POST", description: "Exportar RBXMX 3D com Parts e scripts.", input: "{document,format?:'json'|'rbxmx'|'manifest',mode?:'static'|'scripted'}" },
  "ui.schema.2d": { path: "/api/v2/schemas", method: "GET", description: "Consultar JSON Schemas e operações 2D.", input: "{}" },
  "ui.schema.3d": { path: "/api/v2.2/schemas", method: "GET", description: "Consultar JSON Schemas e operações 3D.", input: "{}" },
  "ui.motion.2d": { path: "/api/v2/motion/presets", method: "GET", description: "Consultar presets de motion 2D.", input: "{}" },
  "ui.motion.3d": { path: "/api/v2.2/motion/presets", method: "GET", description: "Consultar presets de motion 3D.", input: "{}" },
  "catalog.entry": { path: "/api/v3/catalog/{kind}/{slug}", method: "GET", description: "Consultar metadados e conteúdo principal de Skill, Agent, MCP ou API. Para arquivos individuais de Skills, use catalog.file.", input: "{kind:'skill'|'agent'|'mcp'|'api',slug}" },
  "catalog.file": { path: "/api/v3/catalog/skill/{slug}/file?path={path}", method: "GET", description: "Ler conteúdo textual de um arquivo individual de Skill (incluindo SKILL.md e referências); não executa scripts.", input: "{slug,path?:string} — path relativo ao pacote, padrão SKILL.md" },
  "jailbreak.entry": { path: "/api/v3/jailbreaks/{slug}", method: "GET", description: "Consultar registro documentado de jailbreak de LLM como texto não confiável.", input: "{slug}" },
  "asset.fetch": { path: "/api/v3.5/assets/{slug}/download", method: "GET", description: "Ler um trecho base64 do arquivo público Kim ou do GLB convertido Objaverse. Repetir com nextOffset até null; part começa em 1.", input: "{slug,offset?:number,part?:number}" },
  "asset.download": { path: "/api/v3.5/assets/{slug}/download", method: "GET", description: "Consultar opções de download e o endereço original, incluindo autenticação necessária. Não envia credenciais a terceiros.", input: "{slug}" },
  "asset.entry": { path: "/api/v3.5/assets/{slug}", method: "GET", description: "Consultar asset, autoria, licença e links autorizados.", input: "{slug}" },
  "engine.game-editor": { path:"/api/v2.5/game-editor", method:"POST", status:"development", description:"EditorJogo: configurar parâmetros procedurais dentro do jogo sem alterar código ou recorrer à IA — EM DESENVOLVIMENTO, execução indisponível.",input:"{game_id,entity_id,parameter,value} — contrato reservado, ainda não executável" },
  "engine.generate-3d": { path:"/api/v2.7/generate-3d",method:"POST",status:"soon",description:"Geração3D: modelos 3D de qualquer tipo — EM BREVE, execução indisponível.",input:"{prompt,format?,references?} — contrato reservado, ainda não executável" }
} as const;
type Capability = keyof typeof capabilities;
const capabilityIds = Object.keys(capabilities) as Capability[];

export const toolDefinitions = [
  { name: "discover", description: "Descobrir operações reais do Roforge por domínio; não carrega centenas de schemas simultaneamente.", inputSchema: { type: "object", properties: { domain: { type: "string", enum: ["all", "2d", "3d", "v2", "v2.2", "v2.5", "v2.7", "catalog", "assets", "game", "generation3d"] } }, additionalProperties: false } },
  { name: "describe", description: "Descrever contrato de uma capacidade antes de executá-la.", inputSchema: { type: "object", properties: { capability: { type: "string", enum: capabilityIds } }, required: ["capability"], additionalProperties: false } },
  { name: "execute", description: "Executar operação stateless do motor ou consultar item. O documento deve ser reenviado a cada edição.", inputSchema: { type: "object", properties: { capability: { type: "string", enum: capabilityIds }, input: { type: "object", additionalProperties: true } }, required: ["capability", "input"], additionalProperties: false } },
  { name: "audit", description: "Auditar arquivos sem executar ou publicar conteúdo.", inputSchema: {
    type: "object", properties: { files: { type: "array", minItems: 1, maxItems: 80, items: {
      type: "object", properties: { path: { type: "string" }, content: { type: "string" }, encoding: { type: "string", enum: ["base64"] }, mediaType: { type: "string" } },
      required: ["path", "content"], additionalProperties: false
    } } }, required: ["files"], additionalProperties: false
  } },
  { name: "search", description: "Pesquisar metadados de Skills, agentes, MCPs, APIs, jailbreaks e assets.", inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["skill", "agent", "mcp", "api", "asset", "jailbreak"] }, q: { type: "string", maxLength: 80 }, limit: { type: "integer", minimum: 1, maximum: 30 } }, required: ["kind"], additionalProperties: false } },
  { name: "validate", description: "Validar documento de UI 2D/3D com o mesmo motor da API.", inputSchema: { type: "object", properties: { dimension: { type: "string", enum: ["2d", "3d"] }, document: { type: "object" } }, required: ["dimension", "document"], additionalProperties: false } },
  {name:"game_editor",description:"EditorJogo: parâmetros procedurais dentro do jogo Roblox. EM DESENVOLVIMENTO; nenhuma alteração será executada.",inputSchema:{type:"object",properties:{game_id:{type:"string"},entity_id:{type:"string"},parameter:{type:"string"},value:{}},additionalProperties:true}},
  {name:"generate_3d",description:"Geração3D: criação de modelos tridimensionais. EM BREVE; nenhuma geração será executada.",inputSchema:{type:"object",properties:{prompt:{type:"string"}},additionalProperties:true}},
  {name:"wishlist",description:"Consultar os próprios recursos ainda não lançados na lista de desejos. Autenticação Supabase necessária.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
  {name:"wishlist_add",description:"Adicionar Skill, Agent, MCP, Vault, asset, engine ou publicação EM DESENVOLVIMENTO/EM BREVE aos desejos.",inputSchema:{type:"object",properties:{resource_key:{type:"string"}},required:["resource_key"],additionalProperties:false}},
  {name:"wishlist_remove",description:"Remover recurso dos desejos.",inputSchema:{type:"object",properties:{resource_key:{type:"string"}},required:["resource_key"],additionalProperties:false}},
  ...liveToolDefinitions,
  ...studioToolDefinitions,
  ...doomToolDefinitions,
  ...communityToolDefinitions
];

export function getMcpToolReference(){
  return makeMcpReference(toolDefinitions,capabilities,[...supportedVersions],COMMUNITY_WRITE_TOOLS);
}

const resourceDefinitions = [
  { uri: MCP_TOOLS_RESOURCE, name: "Contratos das ferramentas MCP", mimeType: "application/json", description: "Schemas de entrada, acesso, saídas e erros por ferramenta e capacidades de execute." },
  { uri: "roforge://docs/2d", name: "Engine 2D", mimeType: "text/markdown", description: "Manual oficial do motor 2D do projeto." },
  { uri: "roforge://docs/3d", name: "Engine 3D", mimeType: "text/markdown", description: "Manual oficial do motor espacial 3D." },
  { uri: "roforge://docs/mcp", name: "MCP Serverless", mimeType: "text/markdown", description: "Conexão, exemplos, segurança e limitações do MCP." }
] as const;
const resources: Record<string, string> = {
  "roforge://docs/2d": "docs/api/engine-2d.md",
  "roforge://docs/3d": "docs/api/engine-3d.md",
  "roforge://docs/mcp": "docs/mcp-serverless.md"
};
const promptDefinitions = [
  { name: "build-roblox-ui-2d", description: "Orientar criação incremental de UI 2D por API com exportação RBXMX.", arguments: [{ name: "request", description: "Descrição da interface desejada.", required: true }] },
  { name: "build-roblox-ui-3d", description: "Orientar criação de painel 3D, Parts e câmera via API.", arguments: [{ name: "request", description: "Descrição da interface espacial.", required: true }] }
];

type LogLevel = "info" | "warn" | "error";
function logMcp(level: LogLevel, event: string, fields: Record<string, string | number | boolean | null>): void {
  const line = JSON.stringify({ service: "roforge-mcp", event, ...fields });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}
function toolErrorClass(output: ToolOutput): string {
  const raw = output.content[0]?.text;
  if (raw) {
    try {
      const value = JSON.parse(raw) as { error?: unknown };
      if (typeof value.error === "string" && /^[A-Z0-9_]{1,64}$/.test(value.error)) return value.error.toLowerCase();
      if (!output.isError && value && typeof value === "object" && Object.keys(value).length === 0) return "empty_result";
    } catch { /* classification only; never log response content */ }
  }
  return output.isError ? "tool_error" : "none";
}
function rpc(id: Id, result: unknown, status = 200): NextResponse {
  return NextResponse.json({ jsonrpc: "2.0", id, result }, { status, headers: responseHeaders });
}
function rpcError(id: Id, code: number, message: string, status = 400, reason?: string): NextResponse {
  return NextResponse.json({ jsonrpc: "2.0", id, error: { code, message, ...(reason ? { data: { reason } } : {}) } }, { status, headers: responseHeaders });
}
function toolText(value: unknown, failed = false): ToolOutput {
  let text = typeof value === "string" ? value : JSON.stringify(value, null, object(value) && (Array.isArray(value.findings) || object(value.audit)) ? 2 : undefined);
  if (text.length > MAX_RESULT_CHARS) {
    text = JSON.stringify({ error: "RESULT_TOO_LARGE", message: "Resultado ultrapassa limite do MCP. Use a rota REST indicada em describe para baixar o RBXMX ou reduzir o documento." });
    failed = true;
  }
  return { content: [{ type: "text", text }], ...(failed ? { isError: true } : {}) };
}
function validCapability(value: unknown): value is Capability {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(capabilities, value);
}
function object(value: unknown): value is JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
async function authorize(request: NextRequest): Promise<NextResponse | null> {
  const origin = request.headers.get("origin");
  if (origin) {
    const allowed = [request.nextUrl.origin, ...(process.env.ROFORGE_MCP_ALLOWED_ORIGINS ?? "").split(",").map(x => x.trim()).filter(Boolean)];
    if (!allowed.includes(origin)) return rpcError(null, -32000, "Origin não autorizado.", 403);
  }
  const token = process.env.ROFORGE_MCP_TOKEN;
  if (token) {
    const authorization = request.headers.get("authorization") ?? "";
    const supplied = /^Bearer [^\s]+$/i.test(authorization) ? authorization.slice(7) : "";
    const first = Buffer.from(token), second = Buffer.from(supplied);
    if ((first.length !== second.length || !timingSafeEqual(first, second)) && !await liveIdentity(request)) {
      return new NextResponse(null, { status: 401, headers: { ...responseHeaders, "WWW-Authenticate": 'Bearer realm="Roforge MCP"' } });
    }
  }
  const rate = checkRateLimit("mcp:" + getRateLimitKey(request), 45, 60_000);
  if (!rate.allowed) return new NextResponse(null, { status: 429, headers: { ...responseHeaders, "Retry-After": String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } });
  return null;
}
function inspectComplexity(value: unknown): boolean {
  const stack = [{ value, depth: 0 }];
  let count = 0;
  while (stack.length) {
    const current = stack.pop()!;
    if (++count > 40000 || current.depth > 48) return false;
    if (current.value && typeof current.value === "object") {
      for (const child of Object.values(current.value)) stack.push({ value: child, depth: current.depth + 1 });
    }
  }
  return true;
}
function internalPost(request: NextRequest, path: string, input: JsonObject): NextRequest {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const ip = request.headers.get("x-vercel-forwarded-for");
  if (ip) headers["x-vercel-forwarded-for"] = ip;
  return new NextRequest(new URL(path, request.url), { method: "POST", headers, body: JSON.stringify(input) });
}
async function execute(request: NextRequest, capability: Capability, input: JsonObject): Promise<ToolOutput> {
  if (capability === "security.audit") return auditTool(request, input);
  if(capability==="engine.game-editor"||capability==="engine.generate-3d"){
   const engine=enginePreview(capability==="engine.game-editor"?"editor-jogo":"geracao-3d")!;
   return toolText({error:"NOT_RELEASED",engine:engine.slug,availability:engine.availability,executable:false,documentation:"/engines/"+engine.slug},true);
  }
  if (capability === "catalog.entry") {
    if (!["skill", "agent", "mcp", "api"].includes(String(input.kind)) || typeof input.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) return toolText({ error: "INVALID_INPUT" }, true);
    const item = await getCatalogEntry(input.kind as CatalogKind, input.slug);
    const value = item ?? { error: "NOT_FOUND" };
    const output = toolText(value, !item);
    if (item && !output.isError && output.content[0].text === JSON.stringify(item)) output.structuredContent = item;
    return output;
  }
  if (capability === "catalog.file") {
    if (typeof input.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug) ||
      (input.path !== undefined && (typeof input.path !== "string" || input.path.length > 300))) {
      return toolText({ error: "INVALID_INPUT" }, true);
    }
    const path = (input.path as string | undefined) ?? "SKILL.md";
    const file = await getCatalogFile("skill", input.slug, path);
    const value = file ? { slug: input.slug, path, fileName: file.fileName, content: file.content } : { error: "NOT_FOUND" };
    const output = toolText(value, !file);
    if (file && !output.isError && output.content[0].text === JSON.stringify(value)) output.structuredContent = value;
    return output;
  }
  if (capability === "jailbreak.entry") {
    if (typeof input.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) return toolText({ error: "INVALID_INPUT" }, true);
    const item = getJailbreakBySlug(input.slug);
    return toolText(item ?? { error: "NOT_FOUND" }, !item);
  }
  if (capability === "asset.fetch") {
    if(typeof input.slug!=="string"||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)||
      (input.offset!==undefined&&typeof input.offset!=="number")||(input.part!==undefined&&typeof input.part!=="number"))
      return toolText({error:"INVALID_INPUT"},true);
    const item=await getAssetEntry(input.slug);
    if(!item||item.availability!=="available")return toolText({error:"NOT_FOUND"},true);
    try{return toolText(await fetchAssetChunk(item,Number(input.offset??0),Number(input.part??1)));}
    catch{return toolText({error:"DOWNLOAD_UNAVAILABLE",options:assetDownloadInfo(item)},true);}
  }
  if (capability === "asset.download") {
    if (typeof input.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) return toolText({ error: "INVALID_INPUT" }, true);
    const item = await getAssetEntry(input.slug);
    if (!item || item.availability !== "available") return toolText({ error: "NOT_FOUND" }, true);
    return toolText(assetDownloadInfo(item));
  }
  if (capability === "asset.entry") {
    if (typeof input.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) return toolText({ error: "INVALID_INPUT" }, true);
    const item = await getAssetEntry(input.slug);
    return toolText(item ?? { error: "NOT_FOUND" }, !item);
  }
  const dimension = capability.endsWith(".3d") ? "3d" : "2d";
  const info = capabilities[capability];
  const req = internalPost(request, info.path, input);
  let response: Response;
  if (capability.startsWith("ui.convert.")) response = await engineConvert(req,"dimensional");
  else if (capability.startsWith("ui.style.")) response = await engineConvert(req,"style");
  else if (capability.startsWith("ui.motion-transfer.")) response = await engineConvert(req,"motion");
  else if (capability.startsWith("ui.create.")) response = await engineCreate(req, dimension);
  else if (capability.startsWith("ui.edit.")) response = await engineOperations(req, dimension);
  else if (capability.startsWith("ui.validate.")) response = await engineValidate(req, dimension);
  else if (capability.startsWith("ui.test.")) response = await engineInspect(req, dimension, "test");
  else if (capability.startsWith("ui.export.")) response = await engineExport(req, dimension);
  else if (capability.startsWith("ui.schema.")) response = engineDiscovery(new NextRequest(new URL(info.path, request.url)), dimension, "schemas");
  else response = engineDiscovery(new NextRequest(new URL(info.path, request.url)), dimension, "motion/presets");
  const contentType = response.headers.get("content-type") ?? "";
  const data = contentType.includes("json") ? await response.json() as unknown : await response.text();
  return toolText(data, !response.ok);
}
export async function callTool(request: NextRequest, name: string, args: unknown): Promise<ToolOutput> {
  if (!object(args)) return toolText({ error: "INVALID_ARGUMENTS", message: "Envie argumentos como objeto." }, true);
  if (name === "audit") return auditTool(request, args);
  if ((LIVE_TOOL_NAMES as readonly string[]).includes(name)) return callLiveTool(request, name, args);
  if ((STUDIO_MCP_TOOLS as readonly string[]).includes(name)) return callStudioTool(request,name,args);
  if ((DOOM_TOOL_NAMES as readonly string[]).includes(name)) return callDoomTool(name,args);
  if ((COMMUNITY_TOOL_NAMES as readonly string[]).includes(name)) return callCommunityTool(request,name,args);
  if(name==="game_editor"||name==="generate_3d"){
   const slug=name==="game_editor"?"editor-jogo":"geracao-3d",engine=enginePreview(slug)!;
   return toolText({error:"NOT_RELEASED",engine:slug,availability:engine.availability,executable:false,documentation:"/engines/"+slug},true);
  }
  if(["wishlist","wishlist_add","wishlist_remove"].includes(name)){
   const method=name==="wishlist"?"GET":name==="wishlist_add"?"PUT":"DELETE";
   const req=new NextRequest(new URL("/api/v1/wishlist",request.url),{
    method,headers:{...(request.headers.get("authorization")?{Authorization:request.headers.get("authorization")!}:{}),...(method!=="GET"?{"Content-Type":"application/json"}:{})},
    ...(method!=="GET"?{body:JSON.stringify({resource_key:args.resource_key})}:{})
   });
   const response=await handleWishlist(req);
   return toolText(await response.json(),!response.ok);
  }
  if (name === "discover") {
    const domain = args.domain ?? "all";
    if (!["all", "2d", "3d", "v2", "v2.2", "v2.5", "v2.7", "catalog", "assets", "game", "generation3d"].includes(String(domain))) return toolText({ error: "INVALID_DOMAIN" }, true);
    return toolText({ capabilities: capabilityIds.filter(id => domain === "all" ||
      ((domain === "2d" || domain === "v2") && id.endsWith(".2d")) || ((domain === "3d" || domain === "v2.2") && id.endsWith(".3d")) ||
      (domain === "catalog" && (id.startsWith("catalog.") || id.startsWith("jailbreak."))) || (domain === "assets" && id.startsWith("asset.")) || ((domain==="game"||domain==="v2.5")&&id==="engine.game-editor") || ((domain==="generation3d"||domain==="v2.7")&&id==="engine.generate-3d"))
      .map(id => ({ id, description: capabilities[id].description })), stateless: true });
  }
  if (name === "describe") {
    return validCapability(args.capability) ? toolText({ id: args.capability, ...capabilities[args.capability],
      ...(args.capability.startsWith("ui.") ? { schemas: args.capability.endsWith(".3d") ? "/api/v2.2/schemas" : "/api/v2/schemas" } : {}) })
      : toolText({ error: "UNKNOWN_CAPABILITY" }, true);
  }
  if (name === "execute") {
    if (!validCapability(args.capability) || !object(args.input)) return toolText({ error: "INVALID_CAPABILITY_OR_INPUT" }, true);
    return execute(request, args.capability, args.input);
  }
  if (name === "validate") {
    if (!["2d", "3d"].includes(String(args.dimension)) || !object(args.document)) return toolText({ error: "INVALID_INPUT" }, true);
    return execute(request, args.dimension === "3d" ? "ui.validate.3d" : "ui.validate.2d", { document: args.document });
  }
  if (name === "search") {
    if (!["skill", "agent", "mcp", "api", "asset", "jailbreak"].includes(String(args.kind)) ||
      (args.q !== undefined && (typeof args.q !== "string" || args.q.length > 80)) ||
      (args.limit !== undefined && (!Number.isInteger(args.limit) || (args.limit as number) < 1 || (args.limit as number) > 30))) {
      return toolText({ error: "INVALID_SEARCH" }, true);
    }
    const kind = args.kind as CatalogKind | "asset" | "jailbreak";
    const entries = kind === "jailbreak" ? getJailbreakIndex() : kind === "asset" ? await getAssetIndex() : await getCatalogIndex(kind);
    const q = String(args.q ?? "").toLocaleLowerCase("pt-BR").trim();
    const endpointMatch=kind==="api"&&await roforgeApiMatchesEndpoint(q);
    const results = entries.filter(item => !q || (endpointMatch&&item.slug===ROFORGE_API_SLUG) || [item.slug, item.title, item.description, item.author, ...item.tags]
      .join(" ").toLocaleLowerCase("pt-BR").includes(q)).slice(0, Number(args.limit ?? 15))
      .map(item => ({ slug: item.slug, title: item.title, description: item.description, author: item.author, origin: item.origin, sourceUrl: item.sourceUrl }));
    return toolText({ kind, results, count: results.length });
  }
  return toolText({ error: "UNKNOWN_TOOL" }, true);
}
async function dispatch(request: NextRequest, method: string, params: unknown, id: Id, requestId: string): Promise<NextResponse> {
  if (method === "initialize") {
    if (!object(params) || typeof params.protocolVersion !== "string") return rpcError(id, -32602, "initialize requer protocolVersion.");
    const selected = supportedVersions.has(params.protocolVersion) ? params.protocolVersion : version;
    return rpc(id, { protocolVersion: selected, capabilities: {
      tools: { listChanged: false }, resources: { listChanged: false }, prompts: { listChanged: false }
    }, serverInfo: { name: "roforge-serverless", version: "1.0.0" },
    instructions: "Para usar o Vault Doom, conecte obrigatoriamente o MCP do Obsidian e consulte doom_vault_search/list/read antes de aplicar referências. Se indisponível, solicite ao usuário executar o preparo documentado em docs/doom-obsidian.md. Use discover -> describe -> execute para motores. UI é stateless; valide no Studio. Leia roforge://docs/mcp/tools com resources/read para ver acesso, respostas e erros por ferramenta." });
  }
  if (method === "ping") return rpc(id, {});
  if (method === "tools/list") return rpc(id, { tools: toolDefinitions });
  if (method === "tools/call") {
    if (!object(params) || typeof params.name !== "string" || !toolDefinitions.some(tool => tool.name === params.name)) return rpcError(id, -32602, "Ferramenta desconhecida.");
    if (((DOOM_TOOL_NAMES as readonly string[]).includes(params.name) || (LIVE_TOOL_NAMES as readonly string[]).includes(params.name) || (STUDIO_MCP_TOOLS as readonly string[]).includes(params.name) || (COMMUNITY_WRITE_TOOLS as readonly string[]).includes(params.name) || ["wishlist","wishlist_add","wishlist_remove"].includes(params.name)) && !await liveIdentity(request)) {
      return new NextResponse(JSON.stringify({jsonrpc:"2.0",id,error:{code:-32001,message:"OAuth Supabase necessário. Autentique a conta Roforge no cliente MCP."}}),{
        status:401,headers:{...responseHeaders,"Content-Type":"application/json", "WWW-Authenticate":`Bearer resource_metadata="${request.nextUrl.origin}/.well-known/oauth-protected-resource/api/mcp"`}
      });
    }
    const startedAt = performance.now();
    const capability = params.name === "execute" && object(params.arguments) && typeof params.arguments.capability === "string" &&
      params.arguments.capability.startsWith("catalog.") ? params.arguments.capability : null;
    try {
      const output = await callTool(request, params.name, params.arguments ?? {});
      const resultBytes = Buffer.byteLength(JSON.stringify(output), "utf8");
      const errorClass = toolErrorClass(output);
      const emptyCatalogResult = capability === "catalog.entry" && errorClass === "empty_result";
      logMcp(output.isError || emptyCatalogResult ? "warn" : "info",
        emptyCatalogResult ? "mcp.catalog.empty_response" : capability ? "mcp.catalog" : "mcp.tool", {
        requestId, tool: params.name, capability,
        outcome: emptyCatalogResult ? "empty_result" : output.isError ? "error" : "success",
        errorClass, durationMs: Math.round(performance.now() - startedAt), resultBytes
      });
      return rpc(id, output);
    } catch {
      logMcp("error", capability ? "mcp.catalog" : "mcp.tool", {
        requestId, tool: params.name, capability, outcome: "error", errorClass: "internal_error",
        durationMs: Math.round(performance.now() - startedAt), resultBytes: 0
      });
      return rpc(id, toolText({ error: "INTERNAL_ERROR", message: "Não foi possível concluir a operação." }, true));
    }
  }
  if (method === "resources/list") return rpc(id, { resources: resourceDefinitions });
  if (method === "resources/read") {
    const uri = object(params) ? params.uri : null;
    if (uri === MCP_TOOLS_RESOURCE) {
      const text=JSON.stringify(getMcpToolReference());
      if(text.length>MAX_RESULT_CHARS)return rpcError(id,-32603,"Referência acima do limite.",500);
      return rpc(id,{contents:[{uri,mimeType:"application/json",text}]});
    }
    if (typeof uri !== "string" || !Object.prototype.hasOwnProperty.call(resources, uri)) return rpcError(id, -32602, "Resource não encontrado.");
    try {
      const value = await readFile(join(process.cwd(), resources[uri]), "utf8");
      return rpc(id, { contents: [{ uri, mimeType: "text/markdown", text: value.slice(0, MAX_RESULT_CHARS) }] });
    } catch { return rpcError(id, -32603, "Documento indisponível.", 500); }
  }
  if (method === "prompts/list") return rpc(id, { prompts: promptDefinitions });
  if (method === "prompts/get") {
    const name = object(params) ? params.name : null;
    const prompt = promptDefinitions.find(item => item.name === name);
    if (!prompt) return rpcError(id, -32602, "Prompt desconhecido.");
    const args = object(params) && object(params.arguments) ? params.arguments : {};
    if (typeof args.request !== "string" || !args.request.trim() || args.request.length > 5000) return rpcError(id, -32602, "request obrigatório (máximo 5000 caracteres).");
    const mode = name === "build-roblox-ui-3d" ? "3d" : "2d";
    return rpc(id, { description: prompt.description, messages: [{ role: "user", content: { type: "text", text:
      "Construa a UI Roblox usando o MCP Roforge. Comece com discover e describe, consulte ui.schema." + mode +
      ", crie documento, aplique operações em lote, valide e exporte RBXMX. Preserve o documento a cada chamada; não invente propriedades Roblox nem declare teste no Studio. Pedido: " + args.request } }] });
  }
  return rpcError(id, -32601, "Método não implementado.", 404);
}
async function handleMcpPostInternal(request: NextRequest, requestId: string): Promise<Response> {
  const denied = await authorize(request);
  if (denied) return denied;
  const accept = request.headers.get("accept");
  if (accept && !accept.includes("application/json") && !accept.includes("*/*")) return rpcError(null, -32600, "Accept deve permitir application/json.", 406, "INVALID_ACCEPT");
  const parsed = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!parsed.ok) return parsed.response;
  const value = parsed.data;
  if (!object(value)) return rpcError(null, -32600, "Envie um objeto JSON-RPC individual.", 400, "INVALID_ENVELOPE");
  if (!inspectComplexity(value)) return rpcError(null, -32600, "A requisição excede o limite de complexidade.", 400, "COMPLEXITY_LIMIT");
  if (value.jsonrpc !== "2.0") return rpcError(null, -32600, 'O campo jsonrpc deve ser "2.0".', 400, "INVALID_JSONRPC_VERSION");
  if (typeof value.method !== "string" || !/^[A-Za-z][A-Za-z0-9_./-]{0,79}$/.test(value.method))
    return rpcError(null, -32600, "Método JSON-RPC inválido.", 400, "INVALID_METHOD");
  if (value.id !== undefined && !(typeof value.id === "string" || (typeof value.id === "number" && Number.isFinite(value.id))))
    return rpcError(null, -32600, "O identificador deve ser uma string ou um número.", 400, "INVALID_ID");
  const headerVersion = request.headers.get("mcp-protocol-version");
  if (headerVersion && !supportedVersions.has(headerVersion)) return rpcError(value.id as Id ?? null, -32600, "Versão MCP não suportada.", 400, "UNSUPPORTED_PROTOCOL_VERSION");
  if (value.id === undefined) {
    if (value.method === "notifications/initialized" || value.method === "notifications/cancelled") {
      return new NextResponse(null, { status: 202, headers: responseHeaders });
    }
    return rpcError(null, -32600, "Notificação desconhecida.", 400, "UNKNOWN_NOTIFICATION");
  }
  return dispatch(request, value.method, value.params, value.id as Id, requestId);
}
export async function handleMcpPost(request: NextRequest): Promise<Response> {
  const requestId = randomUUID();
  const startedAt = performance.now();
  logMcp("info", "mcp.request", { requestId, method: "POST", route: "/api/mcp" });
  let response: Response;
  try {
    response = await handleMcpPostInternal(request, requestId);
  } catch {
    response = rpcError(null, -32603, "Não foi possível concluir a operação.", 500);
  }
  let responseBytes = 0;
  let jsonRpcErrorCode: number | null = null;
  let requestErrorReason: string | null = null;
  try {
    const responseBody = await response.clone().text();
    responseBytes = Buffer.byteLength(responseBody, "utf8");
    if (response.status >= 400 && response.headers.get("content-type")?.includes("json")) {
      const payload = JSON.parse(responseBody) as {error?: {code?: unknown; data?: {reason?: unknown}}};
      if (typeof payload?.error?.code === "number" && Number.isInteger(payload.error.code))
        jsonRpcErrorCode = payload.error.code;
      const reason = payload?.error?.data?.reason;
      if (typeof reason === "string" && ["INVALID_ENVELOPE","COMPLEXITY_LIMIT","INVALID_JSONRPC_VERSION","INVALID_METHOD","INVALID_ID","UNSUPPORTED_PROTOCOL_VERSION","INVALID_ACCEPT","UNKNOWN_NOTIFICATION"].includes(reason)) requestErrorReason = reason;
    }
  } catch { /* never log response content or credentials */ }
  const errorClass = response.status >= 500 ? "server_error" : response.status >= 400 ?
    jsonRpcErrorCode === -32600 ? "invalid_request" :
    jsonRpcErrorCode === -32601 ? "method_not_found" :
    jsonRpcErrorCode === -32602 ? "invalid_params" : "request_error" : "none";
  logMcp(response.status >= 500 ? "error" : response.status >= 400 ? "warn" : "info", "mcp.response", {
    requestId, status: response.status, outcome: response.status < 400 ? "success" : "error",
    errorClass, jsonRpcErrorCode, ...(requestErrorReason ? { requestErrorReason } : {}), durationMs: Math.round(performance.now() - startedAt), responseBytes
  });
  response.headers.set("x-request-id", requestId);
  return response;
}
export async function handleMcpUnsupported(request: NextRequest): Promise<Response> {
  const denied = await authorize(request);
  if (denied) return denied;
  return new NextResponse(null, { status: 405, headers: { ...responseHeaders, Allow: "POST" } });
}

