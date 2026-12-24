import {NextRequest,NextResponse} from "next/server";
import {directiveFilterSchema,filterDirectives,getDirectiveIndex} from "@/lib/directives";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:NextRequest){
  const rate=checkRateLimit("directives:"+getRateLimitKey(request),60,60000);
  if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{...headers,"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
  
  const params=request.nextUrl.searchParams;
  const keys=Array.from(params.keys());
  if(keys.some(key=>!["origin","scope","q"].includes(key)||params.getAll(key).length!==1))
    return NextResponse.json({error:{code:"INVALID_QUERY",message:"Parâmetros desconhecidos ou repetidos."}},{status:400,headers});
  const parsed=directiveFilterSchema.safeParse(Object.fromEntries(params));
  if(!parsed.success)return NextResponse.json({error:{code:"INVALID_QUERY",message:"Filtros inválidos."}},{status:400,headers});
  const items=filterDirectives(await getDirectiveIndex(),parsed.data);
  return NextResponse.json({data:items,meta:{count:items.length,catalogStatus:"curated"}},{headers});
}
