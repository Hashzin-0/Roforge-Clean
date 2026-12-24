import {NextRequest} from "next/server";
import {basename} from "node:path";
import {getRateLimitKey} from "@/lib/server/request-guard";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getVantaFiles,MAX_VAULT_ZIP_BYTES,readVantaFile,vaultMediaType,vaultRawFileUrl} from "@/lib/vault-files";
import {getVaultEntry} from "@/lib/resource-catalog";
type Props={params:Promise<{slug:string}>};
export async function GET(request:NextRequest,{params}:Props){
 const limit=checkRateLimit("vault-file:"+getRateLimitKey(request),60,60_000);
 if(!limit.allowed)return new Response("Muitas requisições.",{status:429,headers:{"Retry-After":String(Math.ceil((limit.resetAt-Date.now())/1000))}});
 const {slug}=await params;
 const entry=await getVaultEntry(slug);
 if(entry&&entry.availability!=="available")return new Response("Recurso ainda não lançado.",{status:423,headers:{"Cache-Control":"no-store"}});
 const path=new URL(request.url).searchParams.get("path")??"";
 const file=(await getVantaFiles(slug)).find(f=>f.path===path);
 if(!path||path.length>600||!file)return new Response("Arquivo não encontrado.",{status:404});
 if(file.size>MAX_VAULT_ZIP_BYTES&&entry?.sourceUrl){
  const raw=vaultRawFileUrl(entry.sourceUrl,path);
  if(raw)return Response.redirect(raw,302);
 }
 const data=await readVantaFile(slug,path);if(!data)return new Response("Arquivo não encontrado.",{status:404});
 const kind=vaultMediaType(path);
 const inline=(kind.startsWith("image/")||kind==="audio/mpeg"||kind==="video/mp4")&&new URL(request.url).searchParams.get("download")!=="1";
 const disposition=(inline?"inline":"attachment")+'; filename="'+basename(path).replace(/[^\p{L}\p{N}._ -]/gu,"_")+'"';
 return new Response(new Uint8Array(data),{headers:{"Content-Type":kind,"Content-Disposition":disposition,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox","Cache-Control":"public,max-age=3600","Content-Length":String(data.length)}});
}
