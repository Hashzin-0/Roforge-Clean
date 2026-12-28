import {NextRequest} from "next/server";
import {z} from "zod";
import {adminClient,actorFrom,answer,denied,guard,jsonInput} from "@/lib/server/community-phase4-core";
import {staffRole,roleRank} from "@/lib/server/team-roles";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {resourceAvailability} from "@/lib/server/resource-wishlist-api";
import {restrictWrite} from "@/lib/server/security-access";
import {invalidatePublicHype,invalidateVaultAvailability} from "@/lib/server/catalog-cache-invalidation";
export async function handleReleases(req:NextRequest){
 const rate=guard(req);if(rate)return rate;
 const db=adminClient();if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const user=await actorFrom(req);if(!user)return denied("NOT_FOUND",404);
 const role=await staffRole(db,user.id).catch(()=>null);
 if(!role||roleRank(role)<3||await restrictWrite(db,user.id))return denied("NOT_FOUND",404);
 if(req.method!=="POST")return denied("METHOD_NOT_ALLOWED",405);
 const input=await jsonInput(req);if("error" in input)return input.error!;
 const parsed=z.object({resource_key:ResourceKey,availability:z.enum(["development","soon","available"])}).strict().safeParse(input.value);
 if(!parsed.success)return denied("INVALID_RELEASE");
 const {resource_key:key,availability}=parsed.data;
 if(key.startsWith("catalog:engine:")&&availability==="available")return denied("ENGINE_NOT_IMPLEMENTED",409);
 const resource=await resolveResource(db,key);
 if(!resource||key.startsWith("community:"))return denied("RESOURCE_NOT_FOUND",404);
 const current=await resourceAvailability(db,key);
 if(!current)return denied("RESOURCE_NOT_FOUND",404);
 const {data:existing}=await db.from("resource_launches").select("availability").eq("resource_key",key).maybeSingle();
 // A resource must have an explicit non-released state before its first release event.
 if(!existing&&availability==="available"&&current==="available")return denied("ALREADY_RELEASED",409);
 if(!existing&&availability==="available")return denied("REGISTER_UNRELEASED_STATE_FIRST",409);
 if(existing?.availability==="available"&&availability!=="available")return denied("ALREADY_RELEASED",409);
 const {error}=await db.from("resource_launches").upsert({resource_key:key,title:resource.title,target_url:resource.url,availability,updated_by:user.id,updated_at:new Date().toISOString()},{onConflict:"resource_key"});
 if(error)return denied("RELEASE_UPDATE_FAILED",503);
 if(key.startsWith("catalog:vault:"))invalidateVaultAvailability(key.slice("catalog:vault:".length));
 else if(key.startsWith("catalog:"))invalidatePublicHype(key.split(":")[1]);
 await db.from("team_audit_logs").insert({actor_id:user.id,action:"resource_availability_changed",detail:{resource_key:key,previous:existing?.availability??null,availability}});
 return answer({resource_key:key,availability,notification_triggered:existing?.availability!=="available"&&availability==="available"});
}
