import {NextRequest} from "next/server";
import {getDirectiveBySlug} from "@/lib/directives";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
export async function GET(request:NextRequest,{params}:{params:Promise<{slug:string}>}){
  const rate=checkRateLimit("directive-download:"+getRateLimitKey(request),40,60000);
  if(!rate.allowed)return new Response("Limite de downloads excedido.",{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000)),"Cache-Control":"no-store"}});
  const {slug}=await params;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return new Response("Diretriz não encontrada.",{status:404});
  const item=await getDirectiveBySlug(slug);
  if(!item)return new Response("Diretriz não encontrada.",{status:404});
  return new Response(item.content+"\n",{headers:{"Content-Type":"text/markdown; charset=utf-8","Content-Disposition":'attachment; filename="'+slug+'.md"',"X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=300"}});
}
