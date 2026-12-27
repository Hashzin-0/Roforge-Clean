import {NextRequest} from "next/server";
import {z} from "zod";
import {readCatalogTab} from "@/lib/catalog-tabs";
import {getReferenceHypeServer,resolveNativeHype} from "@/lib/reference-catalog-hype-server";
import {isUsageKey} from "@/lib/community/usage-key";
import {HYPE_SAMPLE_LIMIT,isHypeKind} from "@/lib/catalog-hype";
import {readBoundedJson} from "./request-guard";
import {answer,denied,type DB} from "./community-phase4-core";
import {invalidatePublicHype} from "./catalog-cache-invalidation";
import {flagSuspiciousInteraction} from "./security-access";

const input=z.object({key:z.string().refine(key=>isUsageKey(key)&&key.startsWith("catalog:")&&isHypeKind(key.split(":")[1]))}).strict();
type Actor={id:string;created_at?:string};

export async function handleCatalogHype(req:NextRequest,db:DB,authenticate:()=>Promise<Actor|null>){
 const params=req.nextUrl.searchParams;
 if(req.method==="GET"&&!params.has("key")){
  const results=await getReferenceHypeServer(readCatalogTab(params.get("tab")),(params.get("q")??"").slice(0,80));
  return answer({results,ranked_sample_limit_per_kind:HYPE_SAMPLE_LIMIT});
 }
 if(!["GET","PUT","DELETE"].includes(req.method))return denied("METHOD_NOT_ALLOWED",405);
 const actor=await authenticate();if(!actor)return denied("AUTH_REQUIRED",401);
 let value:unknown={key:params.get("key")};
 if(req.method!=="GET"){
  const body=await readBoundedJson(req,2048);if(!body.ok)return body.response;value=body.data;
 }
 const parsed=input.safeParse(value);if(!parsed.success)return denied("INVALID_RESOURCE");
 const key=parsed.data.key;
 const item=await resolveNativeHype(key);if(!item)return denied("NOT_FOUND",404);
 const reactions=db.from("catalog_public_hypes");
 let active:boolean;
 if(req.method==="GET"){
  const {data,error}=await reactions.select("resource_key").eq("resource_key",key).eq("user_id",actor.id).maybeSingle();
  if(error)throw error;
  active=!!data;
 }else{
  active=req.method==="PUT";
  if(active){
   if(item.availability!=="available")return denied("NOT_RELEASED",423);
   if(item.author){
    const owner=await db.from("catalog_author_profiles").select("manager_id").eq("author",item.author).maybeSingle();
    if(owner.error)throw owner.error;
    if(owner.data?.manager_id===actor.id)return denied("SELF_REACTION_FORBIDDEN",403);
   }
   const risk=await flagSuspiciousInteraction(db,req,actor,key,"hype");
   if(risk.suspicious)return denied("COORDINATED_ACTIVITY_REVIEW_REQUIRED",409);
  }
  const update=active
    ?await reactions.upsert({resource_key:key,user_id:actor.id},{onConflict:"resource_key,user_id",ignoreDuplicates:true})
    :await reactions.delete().eq("resource_key",key).eq("user_id",actor.id);
  if(update.error)throw update.error;
  invalidatePublicHype();
 }
 const stat=await db.from("catalog_public_hypes").select("resource_key",{count:"exact",head:true}).eq("resource_key",key);
 // A write has already committed here; avoid presenting a readback failure as
 // a rejected reaction. The client reconciles independently with the ranking.
 return answer(stat.error||stat.count===null?{active}:{active,hypes:stat.count});
}

