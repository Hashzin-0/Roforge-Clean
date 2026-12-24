import {NextRequest,NextResponse} from "next/server";
import {PLATFORM_ADAPTERS} from "@/lib/capabilities/platforms";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
export async function GET(request:NextRequest){
 const key=getRateLimitKey(request),rate=checkRateLimit("platforms:"+key,60,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 
 return NextResponse.json({platforms:PLATFORM_ADAPTERS.map(p=>({id:p.id,label:p.label,docsUrl:p.docsUrl,verifiedOn:p.verifiedOn,supportedArtifacts:[p.skill?"skill":null,p.agent?"agent":null].filter(Boolean),destinations:{skill:p.skill??null,agent:p.agent??null}}))},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
