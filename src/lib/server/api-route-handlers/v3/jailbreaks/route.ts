import {NextRequest,NextResponse} from "next/server";
import {jailbreakFilterSchema,searchJailbreaks} from "@/lib/jailbreaks";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:NextRequest){
 const rate=checkRateLimit("jailbreak-list:"+getRateLimitKey(request),60,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{...headers,"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 const params=request.nextUrl.searchParams;
 if([...params.keys()].some(key=>!["q","category","origin","page","limit"].includes(key)||params.getAll(key).length!==1))
 return NextResponse.json({error:{code:"INVALID_QUERY",message:"Parâmetros desconhecidos ou repetidos."}},{status:400,headers});
 const parsed=jailbreakFilterSchema.safeParse(Object.fromEntries(params));
 if(!parsed.success)return NextResponse.json({error:{code:"INVALID_QUERY",message:"Filtros inválidos."}},{status:400,headers});
 return NextResponse.json(searchJailbreaks(parsed.data),{headers});
}
