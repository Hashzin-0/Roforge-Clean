import { NextRequest, NextResponse } from "next/server";
import { UiDocumentSchema } from "@/lib/ui/schema";
import { exportLuau } from "@/lib/ui/luau-export";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { containsUnscannedImage, getRateLimitKey, readBoundedJson } from "@/lib/server/request-guard";
export async function POST(request: NextRequest) {
 const key=getRateLimitKey(request);const rate=checkRateLimit("ui-export:"+key,12,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED",message:"Limite de exportações excedido."}},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 
 const body=await readBoundedJson(request,8_000_000);if(!body.ok)return body.response;
 const parsed=UiDocumentSchema.safeParse(body.data);
 if(parsed.success&&containsUnscannedImage(parsed.data))return NextResponse.json({error:{code:"BINARY_NOT_SCANNED",message:"Exportação bloqueada: imagens anexadas não foram verificadas por antivírus/sandbox."}},{status:415,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_FAILED",message:"Documento de UI inválido.",details:parsed.error.issues.map(issue=>({path:issue.path.join("."),message:issue.message}))}},{status:400});
 return new NextResponse(exportLuau(parsed.data),{headers:{"Content-Type":"text/plain; charset=utf-8","Content-Disposition":'attachment; filename="roforge-ui.lua"',"X-Content-Type-Options":"nosniff","Cache-Control":"no-store"}});
}
