import { NextRequest, NextResponse } from "next/server";
import { UiDocumentSchema } from "@/lib/ui/schema";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { containsUnscannedImage, getRateLimitKey, readBoundedJson } from "@/lib/server/request-guard";
export async function POST(request: NextRequest) {
 const key=getRateLimitKey(request);const rate=checkRateLimit("validate:"+key,20,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED",message:"Limite de validações excedido."}},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 
 const body=await readBoundedJson(request,8_000_000);if(!body.ok)return body.response;
 const result=UiDocumentSchema.safeParse(body.data);
 if(result.success&&containsUnscannedImage(result.data))return NextResponse.json({error:{code:"BINARY_NOT_SCANNED",message:"Documentos com imagens anexadas não recebem aval pela API até a integração de antivírus/sandbox. Envie a imagem à auditoria para identificação; ela permanecerá bloqueada."}},{status:415,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 if(!result.success)return NextResponse.json({valid:false,errors:result.error.issues.map(issue=>({path:issue.path.join("."),message:issue.message}))},{status:400,headers:{"Cache-Control":"no-store"}});
 return NextResponse.json({valid:true,data:result.data},{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
