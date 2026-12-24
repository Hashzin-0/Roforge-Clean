import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "./rate-limit";
import { containsUnscannedImage, getRateLimitKey, readBoundedJson } from "./request-guard";
import { UiDocumentSchema, type UiNode } from "@/lib/ui/schema";
import {
  UiApiBatchSchema, UiApiCreateSchema, UiApiOperationError,
  applyApiOperations, assertEngineDimension, createApiDocument, type EngineDimension
} from "@/lib/ui/api-operations";
import { exportLuau } from "@/lib/ui/luau-export";
import { exportRbxmx } from "@/lib/ui/rbxmx-export";
import { components, getComponentProperties } from "@/lib/registry/components";
import { MOTION_PRESETS } from "@/lib/ui/motion-presets";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import { DEFAULT_SPATIAL3D, DEFAULT_GAMEPLAY_CAMERA, surfaceDimensions } from "@/lib/ui/editor3d";
import { engineJsonSchemas } from "@/lib/ui/api-json-schemas";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
function error(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status, headers });
}
function allow(request: NextRequest, dimension: EngineDimension, operation: string, limit = 20): NextResponse | null {
  const rate = checkRateLimit("engine:" + dimension + ":" + operation + ":" + getRateLimitKey(request), limit, 60_000);
  return rate.allowed ? null : NextResponse.json({ error: { code: "RATE_LIMITED", message: "Limite de requisições excedido." } },
    { status: 429, headers: { ...headers, "Retry-After": String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } });
}
async function body(request: NextRequest) {
  const result = await readBoundedJson(request, 8_000_000);
  if (!result.ok) return result;
  const stack: Array<{ value: unknown; depth: number }> = [{ value: result.data, depth: 0 }];
  let count = 0;
  while (stack.length) {
    const { value, depth } = stack.pop()!;
    if (++count > 120_000 || depth > 48) {
      return { ok: false as const, response: error("JSON_COMPLEXITY_LIMIT", "Profundidade ou complexidade do JSON excedida.", 413) };
    }
    if (value && typeof value === "object") {
      const values: unknown[] = Array.isArray(value) ? value : Object.values(value);
      for (const child of values) stack.push({ value: child, depth: depth + 1 });
    }
  }
  return result;
}
function parseDocument(value: unknown, dimension: EngineDimension) {
  const parsed = UiDocumentSchema.safeParse(value);
  if (!parsed.success) return { response: error("VALIDATION_FAILED", "Documento UI inválido.", 400,
    parsed.error.issues.map(issue => ({ path: issue.path.join("."), message: issue.message }))) };
  if (containsUnscannedImage(parsed.data)) return { response: error("BINARY_NOT_SCANNED", "Imagem anexada não inspecionada.", 415) };
  try { assertEngineDimension(parsed.data, dimension); } catch (issue) {
    return { response: error("INVALID_ENGINE_DIMENSION", (issue as Error).message) };
  }
  return { document: parsed.data };
}
export async function engineCreate(request: NextRequest, dimension: EngineDimension) {
  const denied = allow(request, dimension, "create");
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  if (containsUnscannedImage(input.data)) return error("BINARY_NOT_SCANNED", "Imagem anexada não inspecionada.", 415);
  const parsed = UiApiCreateSchema.safeParse(input.data);
  if (!parsed.success) return error("VALIDATION_FAILED", "Dados de criação inválidos.", 400, parsed.error.issues);
  try { return NextResponse.json({ data: createApiDocument(parsed.data, dimension), meta: { dimension, stateless: true } }, { headers }); }
  catch (issue) { return error("VALIDATION_FAILED", issue instanceof Error ? issue.message : "Documento inválido."); }
}
export async function engineImport(request: NextRequest, dimension: EngineDimension) {
  const denied = allow(request, dimension, "import");
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  const selected = input.data && typeof input.data === "object" && "document" in input.data
    ? (input.data as { document: unknown }).document : input.data;
  const parsed = parseDocument(selected, dimension);
  return parsed.response ?? NextResponse.json({ data: parsed.document, meta: { dimension, stateless: true } }, { headers });
}
export async function engineValidate(request: NextRequest, dimension: EngineDimension) {
  const denied = allow(request, dimension, "validate");
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  const selected = input.data && typeof input.data === "object" && "document" in input.data
    ? (input.data as { document: unknown }).document : input.data;
  const parsed = parseDocument(selected, dimension);
  return parsed.response ?? NextResponse.json({ valid: true, data: parsed.document }, { headers });
}
export async function engineOperations(request: NextRequest, dimension: EngineDimension) {
  const denied = allow(request, dimension, "operations", 12);
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  if (containsUnscannedImage(input.data)) return error("BINARY_NOT_SCANNED", "Imagem anexada não inspecionada.", 415);
  const parsed = UiApiBatchSchema.safeParse(input.data);
  if (!parsed.success) return error("VALIDATION_FAILED", "Lote inválido.", 400,
    parsed.error.issues.map(issue => ({ path: issue.path.join("."), message: issue.message })));
  try {
    const document = applyApiOperations(parsed.data.document, parsed.data.operations, dimension);
    return NextResponse.json({ data: document, meta: {
      dimension, operationsApplied: parsed.data.operations.length,
      dryRun: parsed.data.dryRun, stateless: true, atomic: true
    } }, { headers });
  } catch (issue) {
    if (issue instanceof UiApiOperationError) return error("OPERATION_FAILED", issue.message, 422, { operationIndex: issue.operationIndex });
    return error("OPERATION_FAILED", issue instanceof Error ? issue.message : "Lote inválido.", 422);
  }
}
export async function engineExport(request: NextRequest, dimension: EngineDimension) {
  const denied = allow(request, dimension, "export", 12);
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  const schema = z.object({
    document: UiDocumentSchema,
    format: z.enum(["json", "luau", "rbxmx", "manifest"]).default("rbxmx"),
    mode: z.enum(["static", "scripted"]).default("static")
  }).strict();
  const parsed = schema.safeParse(input.data);
  if (!parsed.success) return error("VALIDATION_FAILED", "Exportação inválida.", 400, parsed.error.issues);
  const check = parseDocument(parsed.data.document, dimension);
  if (check.response) return check.response;
  const document = check.document!;
  if (parsed.data.format === "json") return NextResponse.json({ data: document }, { headers });
  if (parsed.data.format === "luau" && dimension === "3d") return error("USE_RBXMX_SCRIPTED",
    "Para scripts 3D completos, exporte format=rbxmx com mode=scripted; Luau isolado contém apenas a ScreenGui.", 422);
  if (parsed.data.format === "luau") return new NextResponse(exportLuau(document), {
    headers: { ...headers, "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="roforge-ui.lua"' }
  });
  const result = exportRbxmx(document, parsed.data.mode);
  if (parsed.data.format === "manifest") return NextResponse.json({
    data: { format: "rbxmx", mode: parsed.data.mode, files: result.files, warnings: result.warnings,
      importInstructions: "Importe no Roblox Studio e distribua as pastas pelos serviços indicados." }
  }, { headers });
  return new NextResponse(result.xml, { headers: {
    ...headers, "Content-Type": "application/xml; charset=utf-8",
    "Content-Disposition": 'attachment; filename="RoforgePackage.rbxmx"'
  } });
}
function summarize(root: UiNode) {
  const result: { id: string; className: string; name: string; properties: UiNode["properties"]; children: unknown[] } = {
    id: root.id, className: root.className, name: root.name, properties: root.properties, children: root.children.map(summarize)
  };
  return result;
}
function countNodes(node: UiNode): number { return 1 + node.children.reduce((total, child) => total + countNodes(child), 0); }
export async function engineInspect(request: NextRequest, dimension: EngineDimension, action: "render" | "test" | "optimize") {
  const denied = allow(request, dimension, action, 15);
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  const selected = input.data && typeof input.data === "object" && "document" in input.data
    ? (input.data as { document: unknown }).document : input.data;
  const checked = parseDocument(selected, dimension);
  if (checked.response) return checked.response;
  const doc = checked.document!;
  const nodeCount = countNodes(doc.root) + (doc.spatialParts ?? []).reduce((n, part) =>
    n + part.nodes.reduce((t, node) => t + countNodes(node), 0), 0);
  if (action === "render") return NextResponse.json({ data: {
    type: "scene-description", rasterized: false, engineParityVerified: false, root: summarize(doc.root),
    spatial3d: doc.spatial3d ?? null, spatialParts: doc.spatialParts ?? [],
    gameplayCamera: doc.gameplayCamera ?? null
  }, meta: { dimension, note: "Representação estruturada para visualização; não renderiza pixels do Roblox." } }, { headers });
  if (action === "test") return NextResponse.json({ data: {
    status: "schema-valid", nodeCount, motions: doc.motion?.length ?? 0,
    interactions: doc.interactions?.length ?? 0, responsiveRules: doc.responsive?.length ?? 0,
    runtimeVerified: false, warnings: ["Somente validação estática; eventos e animações precisam de teste no Roblox Studio."]
  } }, { headers });
  return NextResponse.json({ data: { document: doc, nodeCount,
    modified: false, recommendations: ["Use operações em lote e revise propriedades desnecessárias no Studio."],
    note: "Análise não destrutiva: nenhuma otimização automática é aplicada." } }, { headers });
}
export async function engineConvert(request: NextRequest, dimension: EngineDimension) {
  const denied = allow(request, dimension, "convert");
  if (denied) return denied;
  const input = await body(request);
  if (!input.ok) return input.response;
  const schema = z.object({ document: UiDocumentSchema, dropSpatialData: z.boolean().optional() }).strict();
  const parsed = schema.safeParse(input.data);
  if (!parsed.success) return error("VALIDATION_FAILED", "Documento de conversão inválido.", 400, parsed.error.issues);
  if (containsUnscannedImage(parsed.data.document)) return error("BINARY_NOT_SCANNED", "Imagem não inspecionada.", 415);
  try {
    assertEngineDimension(parsed.data.document, dimension);
    if (dimension === "2d") return NextResponse.json({ data: {
      ...parsed.data.document, spatial3d: DEFAULT_SPATIAL3D, gameplayCamera: DEFAULT_GAMEPLAY_CAMERA
    }, meta: { target: "3d", spatialDefaultsAdded: true } }, { headers });
    if ((parsed.data.document.spatialParts?.length || parsed.data.document.gameplayCamera?.enabled) && !parsed.data.dropSpatialData) {
      return error("LOSSY_CONVERSION_REQUIRES_APPROVAL",
        "A conversão remove Parts/câmera. Informe dropSpatialData=true para confirmar.", 409);
    }
    const document: Record<string, unknown> = { ...parsed.data.document };
    delete document.spatial3d;
    delete document.spatialParts;
    delete document.gameplayCamera;
    return NextResponse.json({ data: document, meta: { target: "2d", removedSpatialData: true } }, { headers });
  } catch (issue) { return error("INVALID_ENGINE_DIMENSION", (issue as Error).message); }
}
export function engineDiscovery(request: NextRequest, dimension: EngineDimension, subject: string) {
  const denied = allow(request, dimension, "discovery", 90);
  if (denied) return denied;
  if (subject === "components") return NextResponse.json({ data: components, meta: { catalogStatus: "initial-curated-subset" } }, { headers });
  if (subject === "properties") {
    const className = request.nextUrl.searchParams.get("className");
    if (className && !/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(className)) return error("INVALID_CLASS_NAME", "Classe inválida.");
    return NextResponse.json({ data: className ? getComponentProperties(className) : components.map(component => ({
      className: component.className, properties: getComponentProperties(component.className)
    })) }, { headers });
  }
  if (subject === "motion/presets") return NextResponse.json({ data: MOTION_PRESETS }, { headers });
  if (subject === "templates") return NextResponse.json({ data: [{
    id: "blank", name: "Documento UI em branco",
    document: dimension === "2d" ? createDefaultDocument() : {
      ...createDefaultDocument(), spatial3d: DEFAULT_SPATIAL3D, gameplayCamera: DEFAULT_GAMEPLAY_CAMERA
    }
  }] }, { headers });
  if (subject === "camera/presets") return NextResponse.json({ data: [DEFAULT_GAMEPLAY_CAMERA] }, { headers });
  if (subject === "parts/types") return NextResponse.json({ data: ["Part", "SurfaceGui"] }, { headers });
  if (subject === "interaction/types") return NextResponse.json({ data: ["show", "hide", "toggleVisible", "setText"] }, { headers });
  if (subject === "schemas") return NextResponse.json({ data: engineJsonSchemas(dimension) }, { headers });
  return NextResponse.json({ data: {
    dimension, documentSchemaVersion: "1.0", operations: [
      "addNode", "removeNode", "replaceNode", "renameNode", "setProperty", "removeProperty", "setVectorShape", "setVectorPoint", "removeVectorShape", "addMotionPreset",
      "moveNode", "setName", "setMotion", "setResponsive", "setInteractions", "setTokens", "setComponents",
      ...(dimension === "3d" ? ["setSpatial3d", "addPart", "replacePart", "removePart", "setCamera"] : [])
    ], stateless: true, atomicBatch: true, viewport: dimension === "3d" ? surfaceDimensions(DEFAULT_SPATIAL3D) : null,
    docs: "/api/v1.5/docs/engine/" + dimension
  } }, { headers });
}
