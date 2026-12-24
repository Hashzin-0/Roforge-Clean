import {NextRequest} from "next/server";
import {z} from "zod";
import {adminClient,actorFrom,answer,denied,guard,jsonInput} from "@/lib/server/community-phase4-core";
import {restrictWrite} from "@/lib/server/security-access";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {getCatalogEntry} from "@/lib/catalog";
import {getAssetEntry,getVaultEntry} from "@/lib/resource-catalog";
import {getDirectiveBySlug} from "@/lib/directives";
import {enginePreview} from "@/lib/resource-lifecycle";
import {releaseOverrides} from "@/lib/server/resource-lifecycle";
import type {Availability} from "@/lib/resource-lifecycle";
import type {SupabaseClient} from "@supabase/supabase-js";

export async function resourceAvailability(db:SupabaseClient,key:string):Promise<Availability|null>{
 if(!ResourceKey.safeParse(key).success)return null;
 const [scope,kind,slug]=key.split(":");
 if(scope==="community"){
  const {data}=await db.from("community_submissions").select("status,availability").eq("id",kind).maybeSingle();
  return data?.status==="approved"?(data.availability as Availability):null;
 }
 if(kind==="engine"){
  const engine=enginePreview(slug);return engine?(await releaseOverrides()).get(key)??engine.availability:null;
 }
 if(kind==="vault")return (await getVaultEntry(slug))?.availability??null;
 if(kind==="asset")return (await getAssetEntry(slug))?.availability??null;
 if(["skill","agent","mcp","api"].includes(kind))return (await getCatalogEntry(kind as "skill"|"agent"|"mcp"|"api",slug))?.availability??null;
 if(kind==="diretriz"){
  const directive=await getDirectiveBySlug(slug);
  return directive?(await releaseOverrides()).get(key)??"available":null;
 }
 return null;
}
export async function handleWishlist(req:NextRequest){
 const blocked=guard(req);if(blocked)return blocked;
 const db=adminClient();if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const user=await actorFrom(req);
 if(!user)return denied("AUTH_REQUIRED",401);
 try{
  if(req.method==="GET"){
   const key=req.nextUrl.searchParams.get("resource_key");
   if(key){
    if(!ResourceKey.safeParse(key).success)return denied("INVALID_RESOURCE_KEY");
    const availability=await resourceAvailability(db,key);
    if(!availability)return denied("NOT_FOUND",404);
    const {data,error}=await db.from("resource_wishes").select("resource_key").eq("user_id",user.id).eq("resource_key",key).maybeSingle();
    return error?denied("WISHLIST_UNAVAILABLE",503):answer({availability,wished:availability!=="available"&&Boolean(data)});
   }
   const {data,error}=await db.from("resource_wishes").select("resource_key,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(200);
   if(error)return denied("WISHLIST_UNAVAILABLE",503);
   const results=await Promise.all((data??[]).map(async row=>{
    const availability=await resourceAvailability(db,row.resource_key);
    const resource=await resolveResource(db,row.resource_key);
    return resource&&availability&&availability!=="available"?{...resource,availability,created_at:row.created_at}:null;
   }));
   return answer({results:results.filter(Boolean)});
  }
  if(!["PUT","DELETE"].includes(req.method))return denied("METHOD_NOT_ALLOWED",405);
  const restricted=await restrictWrite(db,user.id);
  if(restricted)return restricted;
  const input=await jsonInput(req);if("error" in input)return input.error!;
  const parsed=z.object({resource_key:ResourceKey}).strict().safeParse(input.value);
  if(!parsed.success)return denied("INVALID_RESOURCE_KEY");
  const key=parsed.data.resource_key;
  if(req.method==="DELETE"){
   const {error}=await db.from("resource_wishes").delete().eq("user_id",user.id).eq("resource_key",key);
   return error?denied("WISHLIST_REMOVE_FAILED",503):answer({wished:false});
  }
  const availability=await resourceAvailability(db,key);
  if(!availability)return denied("RESOURCE_NOT_FOUND",404);
  if(availability==="available")return denied("ALREADY_RELEASED",409);
  const {count}=await db.from("resource_wishes").select("resource_key",{count:"exact",head:true}).eq("user_id",user.id);
  if((count??0)>=200)return denied("WISHLIST_LIMIT",409);
  const {error}=await db.from("resource_wishes").upsert({user_id:user.id,resource_key:key},{onConflict:"user_id,resource_key",ignoreDuplicates:true});
  return error?denied("WISHLIST_SAVE_FAILED",503):answer({wished:true,availability});
 }catch{return denied("WISHLIST_SERVICE_UNAVAILABLE",503);}
}
