import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {FAQInput,FAQPatch} from "@/lib/community/phase4-schema";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {actorFrom,adminClient,answer,canManageResource,denied,guard,jsonInput,requireOwnedResource,relevantNamespace,uuid,type DB,type Namespace} from "@/lib/server/community-phase4-core";
const fields="id,resource_key,author_id,question,answer,position,created_at,updated_at";
async function validFAQSource(db:DB,resourceKey:string,threadId:string,replyId:string){
 if(!resourceKey.startsWith("community:"))return null;
 const {data:thread}=await db.from("community_threads").select("id,submission_id,kind,title,status").eq("id",threadId).maybeSingle();
 if(!thread||thread.kind!=="discussion"||thread.submission_id!==resourceKey.slice(10))return null;
 const {data:reply}=await db.from("community_thread_replies").select("body,thread_id").eq("id",replyId).maybeSingle();
 return reply?.thread_id===threadId?{question:thread.title,answer:reply.body}:null;
}
export async function handleCommunityFaq(req:NextRequest,ns:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id]=path;
 if(area!=="faq")return null;
 if(ns==="v1")return denied("NOT_FOUND",404);
 const throttle=guard(req);if(throttle)return throttle;
 const db=adminClient();if(!db)return denied("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 try{
  const actor=await actorFrom(req);
  if(req.method==="GET"&&id){
   if(!ResourceKey.safeParse(id).success)return denied("INVALID_RESOURCE_KEY");
   const resource=await resolveResource(db,id);if(!resource||!relevantNamespace(ns,resource))return denied("NOT_FOUND",404);
   const {data,error}=await db.from("community_faq_items").select(fields).eq("resource_key",id).order("position").order("created_at",{ascending:true}).limit(100);
   if(error)return denied("FAQ_UNAVAILABLE",503);
   const can_manage=await canManageResource(db,actor,resource);
   return answer({resource,results:data??[],can_manage});
  }
  if(!actor)return denied("AUTH_REQUIRED",401);
  if(req.method==="POST"&&!id){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const p=FAQInput.safeParse(input.value);if(!p.success)return denied("INVALID_FAQ");
   const resource=await requireOwnedResource(db,actor,p.data.resource_key);
   if(!resource||!relevantNamespace(ns,resource))return denied("OWNER_REQUIRED",403);
   const {count}=await db.from("community_faq_items").select("id",{count:"exact",head:true}).eq("resource_key",resource.key);
   if((count??0)>=100)return denied("FAQ_QUOTA",409);
   const {data,error}=await db.from("community_faq_items").insert({...p.data,author_id:actor.id}).select(fields).single();
   return error?denied(error.code==="23505"?"FAQ_DUPLICATE":"FAQ_SAVE_FAILED",error.code==="23505"?409:503):answer({item:data},201);
  }
  if(req.method==="POST"&&id==="from-discussion"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const p=z.object({resource_key:ResourceKey,thread_id:z.string().uuid(),reply_id:z.string().uuid()}).strict().safeParse(input.value);
   if(!p.success)return denied("INVALID_FAQ");
   const resource=await requireOwnedResource(db,actor,p.data.resource_key);
   if(!resource||!relevantNamespace(ns,resource))return denied("OWNER_REQUIRED",403);
   const entry=await validFAQSource(db,p.data.resource_key,p.data.thread_id,p.data.reply_id);
   if(!entry)return denied("THREAD_REPLY_MISMATCH",422);
   const valid=FAQInput.safeParse({...entry,resource_key:resource.key});
   if(!valid.success)return denied("INVALID_FAQ");
   const {data,error}=await db.from("community_faq_items").insert({...valid.data,author_id:actor.id}).select(fields).single();
   return error?denied(error.code==="23505"?"FAQ_DUPLICATE":"FAQ_SAVE_FAILED",error.code==="23505"?409:503):answer({item:data},201);
  }
  if(id&&uuid.test(id)){
   const {data:row}=await db.from("community_faq_items").select("id,resource_key").eq("id",id).maybeSingle();
   if(!row)return denied("NOT_FOUND",404);
   const resource=await requireOwnedResource(db,actor,row.resource_key);
   if(!resource||!relevantNamespace(ns,resource))return denied("FORBIDDEN",403);
   if(req.method==="PATCH"){
    const input=await jsonInput(req);if("error" in input)return input.error!;
    const p=FAQPatch.safeParse(input.value);if(!p.success)return denied("INVALID_FAQ");
    const {error}=await db.from("community_faq_items").update(p.data).eq("id",id);
    return error?denied(error.code==="23505"?"FAQ_DUPLICATE":"FAQ_UPDATE_FAILED",error.code==="23505"?409:503):answer({updated:true});
   }
   if(req.method==="DELETE"){
    const {error}=await db.from("community_faq_items").delete().eq("id",id);
    return error?denied("FAQ_DELETE_FAILED",503):answer({deleted:true});
   }
  }
  return denied("NOT_FOUND",404);
 }catch{return denied("FAQ_UNAVAILABLE",503);}
}
