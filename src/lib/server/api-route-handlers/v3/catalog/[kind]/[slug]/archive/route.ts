import {NextRequest} from "next/server";
import {getCatalogArchive} from "@/lib/catalog";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";
type RouteContext={params:Promise<{kind:string;slug:string}>};
export async function GET(request:NextRequest,{params}:RouteContext){
 const key=getRateLimitKey(request),rate=checkRateLimit("catalog-archive:"+key,12,60000);
 if(!rate.allowed)return new Response("Limite de downloads excedido.",{status:429,headers:{"Retry-After":String(Math.ceil((rate.resetAt-Date.now())/1000)),"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const {kind,slug}=await params;
 if((kind!=="skill"&&kind!=="agent")||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return new Response("Pacote não encontrado.",{status:404,headers:{"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
 try{
  const archive=await getCatalogArchive(kind,slug);
  if(!archive)return new Response("Pacote completo não disponível.",{status:404,headers:{"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
  return new Response(new Uint8Array(archive),{headers:{"Content-Type":"application/zip","Content-Disposition":'attachment; filename="'+slug+'.zip"',"Content-Length":String(archive.length),"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
 }catch(error){
  const message=error instanceof Error?error.message:"Falha ao gerar pacote.";
  const status=message.includes("limite")||message.includes("Quantidade")?413:500;
  return new Response(status===413?"Pacote excede os limites de exportação.":"Não foi possível gerar o pacote.",{status,headers:{"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
 }
}
