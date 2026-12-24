import {NextRequest} from "next/server";
import {getSyncSnapshot,syncPageSize,syncResourceKey} from "@/lib/server/resource-sync-feed";
import {getRateLimitKey} from "@/lib/server/request-guard";
import {checkRateLimit} from "@/lib/server/rate-limit";
const headers={"Access-Control-Allow-Origin":"*","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:NextRequest){
 const quota=checkRateLimit("resource-sync-manifest:"+getRateLimitKey(request),30,60_000);
 if(!quota.allowed)return new Response(null,{status:429,headers:{...headers,"Retry-After":String(Math.ceil((quota.resetAt-Date.now())/1000))}});
 const q=request.nextUrl.searchParams, key=syncResourceKey(q), raw=q.get("page")??"1";
 if(!key||q.getAll("page").length>1||!/^([1-9]|[1-9][0-9])$/.test(raw))return Response.json({error:"INVALID_SYNC_REQUEST"},{status:400,headers});
 try{
  const snapshot=await getSyncSnapshot(key.kind,key.slug);
  const page=Number(raw),totalPages=Math.max(1,Math.ceil((snapshot?.files.length??0)/syncPageSize));
  if(!snapshot||page>totalPages)return Response.json({error:"SYNC_RESOURCE_UNAVAILABLE"},{status:404,headers});
  return Response.json({schemaVersion:1,resource:snapshot.resource,revision:snapshot.revision,
   page,totalPages,files:snapshot.files.slice((page-1)*syncPageSize,page*syncPageSize)},{headers});
 }catch{return Response.json({error:"SYNC_SNAPSHOT_UNAVAILABLE"},{status:503,headers});}
}
