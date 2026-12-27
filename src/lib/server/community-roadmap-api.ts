import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {RoadmapInput,RoadmapPatch} from "@/lib/community/phase4-schema";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {adminClient,actorFrom,answer,denied,guard,jsonInput,canManageResource,requireOwnedResource,relevantNamespace,uuid,type DB,type Namespace} from "@/lib/server/community-phase4-core";
type Row={id:string;resource_key:string;author_id:string;title:string;description:string;status:string;target_version:string;progress:number;position:number;request_thread_id:string|null;created_at:string;updated_at:string};
const fields="id,resource_key,author_id,title,description,status,target_version,progress,position,request_thread_id,created_at,updated_at";
const PublicStatus=["planned","in_progress","completed","canceled"] as const;
async function validLinkedRequest(db:DB,resourceKey:string,threadId:string|null|undefined):Promise<boolean>{
 if(!threadId)return true;
 if(!resourceKey.startsWith("community:"))return false;
 const {data}=await db.from("community_threads").select("id,submission_id,kind").eq("id",threadId).maybeSingle();
 return data?.kind==="request"&&data.submission_id===resourceKey.slice(10);
}
export function groupRoadmap(rows:Row[]){
 return Object.fromEntries(PublicStatus.map(status=>[status,rows.filter(row=>row.status===status)]));
}
export async function handleCommunityRoadmap(req:NextRequest,ns:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id]=path;
 if(area!=="roadmap")return null;
 if(ns==="v1")return denied("NOT_FOUND",404);
 const throttle=guard(req);if(throttle)return throttle;
 const db=adminClient();if(!db)return denied("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 try{
  const actor=await actorFrom(req);
  if(req.method==="GET"&&id){
   if(!ResourceKey.safeParse(id).success)return denied("INVALID_RESOURCE_KEY");
   const resource=await resolveResource(db,id);if(!resource||!relevantNamespace(ns,resource))return denied("NOT_FOUND",404);
   const [{data,error},can_manage]=await Promise.all([
    db.from("community_roadmap_items").select(fields).eq("resource_key",id).order("position").order("created_at",{ascending:false}).limit(100),
    canManageResource(db,actor,resource),
   ]);
   return error?denied("ROADMAP_UNAVAILABLE",503):answer({resource,results:data??[],groups:groupRoadmap((data??[]) as Row[]),can_manage});
  }
  if(!actor)return denied("AUTH_REQUIRED",401);
  if(req.method==="POST"&&!id){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=RoadmapInput.safeParse(input.value);if(!parsed.success)return denied("INVALID_ROADMAP");
   const item=parsed.data,resource=await requireOwnedResource(db,actor,item.resource_key);
   if(!resource||!relevantNamespace(ns,resource))return denied("OWNER_REQUIRED",403);
   if(!await validLinkedRequest(db,item.resource_key,item.request_thread_id))return denied("REQUEST_MISMATCH",422);
   const {count}=await db.from("community_roadmap_items").select("id",{count:"exact",head:true}).eq("resource_key",item.resource_key);
   if((count??0)>=100)return denied("ROADMAP_QUOTA",409);
   const {data,error}=await db.from("community_roadmap_items").insert({...item,progress:item.status==="completed"?100:item.progress,author_id:actor.id}).select(fields).single();
   return error?denied(error.code==="23505"?"REQUEST_ALREADY_PLANNED":"ROADMAP_SAVE_FAILED",error.code==="23505"?409:503):answer({item:data},201);
  }
  if(req.method==="POST"&&id==="from-request"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({thread_id:z.string().uuid(),resource_key:ResourceKey,target_version:z.string().trim().max(60).default("")}).strict().safeParse(input.value);
   if(!parsed.success)return denied("INVALID_ROADMAP");
   const resource=await requireOwnedResource(db,actor,parsed.data.resource_key);
   if(!resource||!relevantNamespace(ns,resource)||!await validLinkedRequest(db,parsed.data.resource_key,parsed.data.thread_id))return denied("REQUEST_MISMATCH",422);
   const {data:thread}=await db.from("community_threads").select("title,body").eq("id",parsed.data.thread_id).maybeSingle();
   if(!thread)return denied("REQUEST_NOT_FOUND",404);
   const {data,error}=await db.from("community_roadmap_items").insert({
    resource_key:resource.key,author_id:actor.id,title:thread.title,description:thread.body,
    request_thread_id:parsed.data.thread_id,target_version:parsed.data.target_version,status:"planned",progress:0
   }).select(fields).single();
   return error?denied(error.code==="23505"?"REQUEST_ALREADY_PLANNED":"ROADMAP_SAVE_FAILED",error.code==="23505"?409:503):answer({item:data},201);
  }
  if(id&&uuid.test(id)){
   const {data:row}=await db.from("community_roadmap_items").select(fields).eq("id",id).maybeSingle();
   if(!row)return denied("NOT_FOUND",404);
   const resource=await requireOwnedResource(db,actor,row.resource_key);
   if(!resource||!relevantNamespace(ns,resource))return denied("FORBIDDEN",403);
   if(req.method==="PATCH"){
    const input=await jsonInput(req);if("error" in input)return input.error!;
    const p=RoadmapPatch.safeParse(input.value);if(!p.success)return denied("INVALID_ROADMAP");
    if(p.data.request_thread_id!==undefined&&!await validLinkedRequest(db,row.resource_key,p.data.request_thread_id))return denied("REQUEST_MISMATCH",422);
    const changes={...p.data,...(p.data.status==="completed"?{progress:100}:{})};
    const {error}=await db.from("community_roadmap_items").update(changes).eq("id",id);
    return error?denied("ROADMAP_UPDATE_FAILED",503):answer({updated:true});
   }
   if(req.method==="DELETE"){
    const {error}=await db.from("community_roadmap_items").delete().eq("id",id);
    return error?denied("ROADMAP_DELETE_FAILED",503):answer({deleted:true});
   }
  }
  return denied("NOT_FOUND",404);
 }catch{return denied("ROADMAP_UNAVAILABLE",503);}
}
