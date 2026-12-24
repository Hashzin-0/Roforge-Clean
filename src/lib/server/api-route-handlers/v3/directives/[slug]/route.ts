import {NextRequest,NextResponse} from "next/server";
import {getDirectiveBySlug} from "@/lib/directives";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:NextRequest,{params}:{params:Promise<{slug:string}>}){
  const rate=checkRateLimit("directive-detail:"+getRateLimitKey(request),60,60000);
  if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{...headers,"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
  
  const {slug}=await params;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return NextResponse.json({error:{code:"INVALID_SLUG"}},{status:400,headers});
  const item=await getDirectiveBySlug(slug);
  if(!item)return NextResponse.json({error:{code:"NOT_FOUND"}},{status:404,headers});
  return NextResponse.json({data:item},{headers});
}
