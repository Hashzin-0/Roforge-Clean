import {NextRequest} from "next/server";
import {readSyncText,syncResourceKey} from "@/lib/server/resource-sync-feed";
import {getRateLimitKey} from "@/lib/server/request-guard";
import {checkRateLimit} from "@/lib/server/rate-limit";
const headers={"Access-Control-Allow-Origin":"*","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox"};
export async function GET(request:NextRequest){
 const quota=checkRateLimit("resource-sync-note:"+getRateLimitKey(request),240,60_000);
 if(!quota.allowed)return new Response(null,{status:429,headers:{...headers,"Retry-After":String(Math.ceil((quota.resetAt-Date.now())/1000))}});
 const q=request.nextUrl.searchParams,key=syncResourceKey(q),path=q.get("path");
 if(!key||!path||q.getAll("path").length!==1)return new Response(null,{status:400,headers});
 try{
  const file=await readSyncText(key.kind,key.slug,path);
  if(!file)return new Response(null,{status:404,headers});
  return new Response(new Uint8Array(file),{headers:{...headers,
   "Content-Type":"text/plain; charset=utf-8","Content-Length":String(file.length)}});
 }catch{return new Response(null,{status:503,headers});}
}
