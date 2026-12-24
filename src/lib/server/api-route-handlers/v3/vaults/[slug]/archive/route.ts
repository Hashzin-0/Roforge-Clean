import {NextRequest} from "next/server";
import {getRateLimitKey} from "@/lib/server/request-guard";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {archiveVantaFiles,MAX_VAULT_ZIP_RESPONSE_BYTES} from "@/lib/vault-files";
import {getVaultEntry} from "@/lib/resource-catalog";
type Props={params:Promise<{slug:string}>};
export async function GET(request:NextRequest,{params}:Props){
 const limit=checkRateLimit("vault-archive:"+getRateLimitKey(request),20,60_000);
 if(!limit.allowed)return new Response("Muitos downloads.",{status:429,headers:{"Retry-After":String(Math.ceil((limit.resetAt-Date.now())/1000))}});
 const {slug}=await params;
 const entry=await getVaultEntry(slug);
 if(entry&&entry.availability!=="available")return new Response("Recurso ainda não lançado.",{status:423,headers:{"Cache-Control":"no-store"}});
 const partRaw=new URL(request.url).searchParams.get("part")??"1";
 if(!/^[1-9]\d{0,3}$/.test(partRaw))return new Response("Parte inválida.",{status:404});
 const part=Number(partRaw);
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return new Response("Vault não encontrado.",{status:404});
 try{
  const archive=await archiveVantaFiles(slug,part);if(!archive)return new Response("Arquivos indisponíveis.",{status:404});
  if(archive.length>MAX_VAULT_ZIP_RESPONSE_BYTES)return new Response("Pacote ZIP excede o limite de entrega do site.",{status:413,headers:{"Cache-Control":"no-store"}});
  return new Response(new Uint8Array(archive),{headers:{"Content-Type":"application/zip","Content-Disposition":'attachment; filename="'+slug+'-parte-'+part+'.zip"',"Content-Length":String(archive.length),"Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff"}});
 }catch(error){const status=error instanceof Error&&/limite|excede/i.test(error.message)?413:500;return new Response("Não foi possível preparar o pacote.",{status,headers:{"Cache-Control":"no-store"}});}
}
