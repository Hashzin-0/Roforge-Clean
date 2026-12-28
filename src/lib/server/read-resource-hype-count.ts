import type {DB} from "./community-phase4-core";

/** Null means the counter could not be read, not that a confirmed vote failed. */
export async function readResourceHypeCount(db:DB,key:string):Promise<number|null>{
 const {data,error}=await db.from("catalog_hype_totals").select("hypes").eq("resource_key",key).maybeSingle();
 // Older deployments keep their authoritative read until the additive
 // migration becomes visible to the API. Do not retry on permission errors.
 if(error?.code==="42P01"||error?.code==="PGRST205"){
  const native=key.startsWith("catalog:");
  const query=native
   ?db.from("catalog_public_hypes").select("resource_key",{count:"exact",head:true}).eq("resource_key",key)
   :db.from("community_reactions").select("submission_id",{count:"exact",head:true}).eq("submission_id",key.slice(10)).eq("kind","hype");
  const legacy=await query;
  return legacy.error?null:legacy.count;
 }
 if(error)return null;
 return data?.hypes??0;
}
