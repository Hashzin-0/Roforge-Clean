import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UiDocumentSchema } from "@/lib/ui/schema";
import { exportRbxmx } from "@/lib/ui/rbxmx-export";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { containsUnscannedImage, getRateLimitKey, readBoundedJson } from "@/lib/server/request-guard";

const ExportRequestSchema = z.object({
  document: UiDocumentSchema,
  mode: z.enum(["static", "scripted"]).default("static"),
  format: z.enum(["rbxmx", "manifest"]).default("rbxmx")
}).strict();

export async function POST(request: NextRequest) {
  const rate = checkRateLimit("ui-rbxmx-export:" + getRateLimitKey(request), 12, 60000);
  if (!rate.allowed) return NextResponse.json(
    { error: { code: "RATE_LIMITED", message: "Limite de exportações excedido." } },
    { status: 429, headers: { "Retry-After": String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } }
  );
  
  const body = await readBoundedJson(request, 8_000_000);
  if (!body.ok) return body.response;
  const parsed = ExportRequestSchema.safeParse(body.data);
  if (!parsed.success) return NextResponse.json({
    error: { code: "VALIDATION_FAILED", message: "Parâmetros de exportação inválidos.",
      details: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) }
  }, { status: 400 });
  if (containsUnscannedImage(parsed.data.document)) return NextResponse.json({
    error: { code: "BINARY_NOT_SCANNED", message: "Exportação bloqueada: imagens não inspecionadas." }
  }, { status: 415, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  const result = exportRbxmx(parsed.data.document, parsed.data.mode);
  const commonHeaders = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
  if (parsed.data.format === "manifest") return NextResponse.json({
    format: "rbxmx", mode: parsed.data.mode, files: result.files, warnings: result.warnings,
    importInstructions: "Importe o .rbxmx como modelo no Roblox Studio; mova as pastas correspondentes para os serviços Roblox."
  }, { headers: commonHeaders });
  return new NextResponse(result.xml, {
    headers: { ...commonHeaders, "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="RoforgePackage.rbxmx"' }
  });
}
