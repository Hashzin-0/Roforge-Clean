import {NextRequest} from "next/server";
import {getCatalogEntry} from "@/lib/catalog";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
type Context={params:Promise<{slug:string}>};
export async function GET(request:NextRequest,{params}:Context){
 const {slug}=await params;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return Response.json({error:"Skill não encontrada."},{status:404});
 const rate=checkRateLimit("skill-refs:"+getRateLimitKey(request),60,60000);
 if(!rate.allowed)return Response.json({error:"Limite de consultas excedido."},{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000))}});
 const skill=await getCatalogEntry("skill",slug);
 if(!skill||skill.origin!=="own")return Response.json({error:"Skill não encontrada."},{status:404});
 return Response.json({data:skill.references??[],meta:{count:skill.references?.length??0,usage:"external-study-only"}},{headers:{"X-Content-Type-Options":"nosniff"}});
}
