import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {convertCapability} from "@/lib/capabilities/converter";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey,readBoundedJson,safeApiError} from "@/lib/server/request-guard";
const F=z.object({path:z.string().min(1).max(300),content:z.string().max(250000)}).strict();
const S=z.object({name:z.string().min(1).max(64),description:z.string().min(1).max(1024),artifactType:z.enum(["skill","agent","plugin"]),targetPlatform:z.enum(["codex","claude-code","vscode-copilot","gemini-cli","opencode"]),scope:z.enum(["project","user"]),files:z.array(F).min(1).max(80),approveReviewFindings:z.boolean().optional().default(false),approveMetadataLoss:z.boolean().optional().default(false)}).strict();
export async function POST(request:NextRequest){
 const key=getRateLimitKey(request);const rate=checkRateLimit("capability-convert:"+key,6,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 
 const body=await readBoundedJson(request,1_600_000);if(!body.ok)return body.response;
 const parsed=S.safeParse(body.data);if(!parsed.success)return NextResponse.json({error:{code:"INVALID_INPUT",message:"Estrutura de conversão inválida."}},{status:400});
 try{return NextResponse.json(convertCapability(parsed.data),{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});}
 catch(error){return safeApiError(error,"CONVERSION_FAILED","Não foi possível converter o pacote; revise os dados e o adaptador de destino.");}
}
