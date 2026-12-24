import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {auditCapabilityWithAntivirus} from "@/lib/capabilities/antivirus";
import {remediateCapability} from "@/lib/capabilities/remediator";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey,readBoundedJson} from "@/lib/server/request-guard";
const Schema=z.object({fix:z.boolean().optional().default(false),files:z.array(z.object({path:z.string().min(1).max(300),content:z.string().max(2_000_000),encoding:z.literal("base64").optional(),mediaType:z.string().max(100).optional()}).strict()).min(1).max(80)}).strict();
export async function POST(request:NextRequest){
 const key=getRateLimitKey(request);const rate=checkRateLimit("capability-audit:"+key,10,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"},meta:{retryAfterSeconds:Math.ceil((rate.resetAt-Date.now())/1000)}},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 
 const params=request.nextUrl.searchParams;
 if([...params.keys()].some(name=>name!=="fix")||params.getAll("fix").length>1||(params.has("fix")&&!["true","false"].includes(params.get("fix")??"")))return NextResponse.json({error:{code:"INVALID_QUERY",message:"Apenas fix=true ou fix=false é permitido."}},{status:400});
 const body=await readBoundedJson(request,8_000_000);if(!body.ok)return body.response;
 const parsed=Schema.safeParse(body.data);if(!parsed.success)return NextResponse.json({error:{code:"INVALID_INPUT",message:"Estrutura de auditoria inválida."}},{status:400});
 try{return NextResponse.json((params.has("fix")?params.get("fix")==="true":parsed.data.fix)?await remediateCapability(parsed.data.files):await auditCapabilityWithAntivirus(parsed.data.files),{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});}
 catch{return NextResponse.json({error:{code:"UNINSPECTABLE_INPUT",message:"O conteúdo não pôde ser inspecionado com segurança."}},{status:415});}
}
