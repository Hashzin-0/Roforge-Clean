import { NextRequest, NextResponse } from "next/server";
import { components } from "@/lib/registry/components";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { getRateLimitKey } from "@/lib/server/request-guard";
export async function GET(request:NextRequest,context:{params:Promise<{className:string}>}) {
 const key=getRateLimitKey(request);const rate=checkRateLimit("catalog-detail:"+key,60,60000);
 if(!rate.allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 
 const {className}=await context.params;
 if(!/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(className))return NextResponse.json({error:{code:"INVALID_CLASS_NAME"}},{status:400});
 const component=components.find(item=>item.className.toLowerCase()===className.toLowerCase());
 if(!component)return NextResponse.json({error:{code:"NOT_FOUND",message:"Classe não encontrada no catálogo inicial."}},{status:404});
 return NextResponse.json({data:component},{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
