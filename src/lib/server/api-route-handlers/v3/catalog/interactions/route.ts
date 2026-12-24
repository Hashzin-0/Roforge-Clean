import {NextRequest} from "next/server";
import {z} from "zod";
import {resolveResource,ResourceKey} from "@/lib/community/resource-keys";
import {actorFrom,adminClient,answer,denied,guard,jsonInput} from "@/lib/server/community-phase4-core";
import {staffRole} from "@/lib/server/team-roles";
import {restrictWrite} from "@/lib/server/security-access";


async function handle(req:NextRequest){
 const limit=guard(req);if(limit)return limit;
 const key=ResourceKey.safeParse(req.nextUrl.searchParams.get("key"));
 if(!key.success||!key.data.startsWith("catalog:"))return denied("INVALID_RESOURCE");
 const db=adminClient();if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const resource=await resolveResource(db,key.data);if(!resource)return denied("NOT_FOUND",404);
 const actor=await actorFrom(req);
 if(req.method!=="GET"){
  if(!actor)return denied("AUTH_REQUIRED",401);
  const restricted=await restrictWrite(db,actor.id);if(restricted)return restricted;
  const terms=await db.from("user_privacy_choices").select("terms_version").eq("user_id",actor.id).maybeSingle();
  if(terms.error)return denied("TERMS_VALIDATION_UNAVAILABLE",503);
  if(terms.data?.terms_version!=="2026-12-13")return denied("TERMS_ACCEPTANCE_REQUIRED",428);
 }
 let moderate=false;
 if(actor){
  const role=await staffRole(db,actor.id);
  moderate=role==="admin"||role==="owner";
  if(!moderate){
   const author=resource.author;
   if(author){
    const {data}=await db.from("catalog_author_profiles").select("manager_id").eq("author",author).maybeSingle();
    moderate=data?.manager_id===actor.id;
   }
  }
 }
 if(req.method==="GET"){
  let query=db.from("catalog_interactions").select("id,kind,body,status,created_at,profiles(username,display_name)").eq("resource_key",key.data);
  query=moderate?query.in("status",["pending","approved"]):query.eq("status","approved");
  const {data,error}=await query.order("created_at",{ascending:false}).limit(100);
  return error?denied("QUERY_FAILED",503):answer({items:data,moderate});
 }
 const input=await jsonInput(req);if("error" in input)return input.error;
 if(req.method==="POST"){
  const parsed=z.object({kind:z.enum(["comment","request","discussion","feedback"]),body:z.string().trim().min(2).max(3000)}).strict().safeParse(input.value);
  if(!parsed.success)return denied("INVALID_POST");
  const {error}=await db.from("catalog_interactions").insert({...parsed.data,author_id:actor!.id,resource_key:key.data});
  return error?denied("WRITE_FAILED",503):answer({status:"pending"},201);
 }
 if(!moderate)return denied("FORBIDDEN",403);
 const parsed=z.object({id:z.string().uuid(),status:z.enum(["approved","rejected"])}).strict().safeParse(input.value);
 if(!parsed.success)return denied("INVALID_DECISION");
 const {data,error}=await db.from("catalog_interactions").update({status:parsed.data.status}).eq("id",parsed.data.id).eq("resource_key",key.data).eq("status","pending").select("id").maybeSingle();
 return error?denied("WRITE_FAILED",503):data?answer(data):denied("NOT_PENDING",409);
}
export const GET=handle;
export const POST=handle;
export const PATCH=handle;
