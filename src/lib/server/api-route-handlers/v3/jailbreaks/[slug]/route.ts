import {NextRequest,NextResponse} from "next/server";
import {getJailbreakBySlug} from "@/lib/jailbreaks";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:NextRequest,{params}:{params:Promise<{slug:string}>}){
 const rate=checkRateLimit("jailbreak-detail:"+getRateLimitKey(request),60,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{...headers,"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 if([...request.nextUrl.searchParams.keys()].length)return NextResponse.json({error:{code:"INVALID_QUERY"}},{status:400,headers});
 const {slug}=await params;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return NextResponse.json({error:{code:"INVALID_SLUG"}},{status:400,headers});
 const entry=getJailbreakBySlug(slug);
 return entry?NextResponse.json({data:entry},{headers}):NextResponse.json({error:{code:"NOT_FOUND"}},{status:404,headers});
}
