import {NextRequest} from "next/server";
import {extname} from "node:path";
import {getCatalogFile} from "@/lib/catalog";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
type RouteContext={params:Promise<{slug:string}>};
export async function GET(request:NextRequest,{params}:RouteContext){
 const key=getRateLimitKey(request),rate=checkRateLimit("skill-file:"+key,40,60000);
 if(!rate.allowed)return new Response("Limite de downloads excedido.",{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000)),"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const {slug}=await params;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return new Response("Arquivo não encontrado.",{status:404,headers:{"X-Content-Type-Options":"nosniff"}});
 const path=new URL(request.url).searchParams.get("path")??"SKILL.md";
 if(path.length>300)return new Response("Arquivo não encontrado.",{status:404,headers:{"X-Content-Type-Options":"nosniff"}});
 const file=await getCatalogFile("skill",slug,path);
 if(!file)return new Response("Arquivo não encontrado.",{status:404,headers:{"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
 const type=({".py":"text/x-python",".yaml":"text/yaml",".yml":"text/yaml",".json":"application/json",".lua":"text/plain",".luau":"text/plain"} as Record<string,string>)[extname(file.fileName).toLowerCase()]??"text/markdown";
 return new Response(file.content,{headers:{"Content-Type":type+"; charset=utf-8","Content-Disposition":`attachment; filename="${file.fileName.replace(/["\\r\\n]/g,"_")}"`,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
}
