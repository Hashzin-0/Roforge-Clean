import {createHash,randomUUID} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {ShowcaseCreate,ShowcaseModerate} from "@/lib/community/phase4-schema";
import {auditCapabilityWithAntivirus} from "@/lib/capabilities/antivirus";
import {adminClient,actorFrom,answer,canManageResource,denied,guard,isAdmin,jsonInput,relevantNamespace,requireOwnedResource,uuid,type DB,type User,type Namespace} from "@/lib/server/community-phase4-core";
const BUCKET="roforge-community-private";
const fields="id,owner_id,primary_resource_key,title,description,demo_url,media_manifest,status,audit_status,created_at,updated_at";
type Media={path:string;name:string;mediaType:string;bytes:number;sha256:string};
type Item={id:string;owner_id:string;primary_resource_key:string;title:string;description:string;demo_url:string|null;media_manifest:Media[];status:string;audit_status:string;created_at:string;updated_at:string};
export function validShowcaseMedia(media:{mediaType:string;content:string}):boolean{
 const b=Buffer.from(media.content,"base64");
 if(!b.length||b.length>1_500_000||b.toString("base64")!==media.content)return false;
 if(media.mediaType==="image/png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(media.mediaType==="image/jpeg")return b.length>=4&&b[0]===255&&b[1]===216&&b[b.length-2]===255&&b[b.length-1]===217;
 if(media.mediaType==="video/mp4")return b.length>12&&b.toString("ascii",4,8)==="ftyp";
 return false;
}
const owned=(item:Item,actor:User|null)=>!!actor&&(item.owner_id===actor.id||isAdmin(actor));
async function find(db:DB,id:string):Promise<Item|null>{
 if(!uuid.test(id))return null;
 const {data}=await db.from("community_showcases").select(fields).eq("id",id).maybeSingle();
 return data as Item|null;
}
async function publicMedia(db:DB,manifest:Media[],all=false){
 const files=all?manifest:manifest.slice(0,1);
 return Promise.all(files.map(async file=>{
  const {data}=await db.storage.from(BUCKET).createSignedUrl(file.path,90);
  return {name:file.name,mediaType:file.mediaType,bytes:file.bytes,url:data?.signedUrl??null};
 }));
}
async function enrich(db:DB,items:Item[],detail=false){
 return Promise.all(items.map(async item=>{
  const resource=await resolveResource(db,item.primary_resource_key);
  if(!resource)return null;
  const media=await publicMedia(db,item.media_manifest,detail);
  return {...item,resource,media,media_manifest:undefined};
 }));
}
export async function handleCommunityShowcase(req:NextRequest,ns:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id,detail]=path;
 if(area!=="showcases")return null;
 if(ns==="v1")return denied("NOT_FOUND",404);
 const blocked=guard(req);if(blocked)return blocked;
 const db=adminClient();if(!db)return denied("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 try{
  const actor=await actorFrom(req);
  if(req.method==="GET"){
   if(!id||id==="mine"){
    if(id==="mine"&&!actor)return denied("AUTH_REQUIRED",401);
    let q=db.from("community_showcases").select(fields);
    const pending=req.nextUrl.searchParams.get("moderation")==="pending";
    if(pending&&!isAdmin(actor))return denied("FORBIDDEN",403);
    if(pending)q=q.eq("status","pending");
    else if(id==="mine")q=q.eq("owner_id",actor!.id);
    else q=q.eq("status","approved");
    const key=req.nextUrl.searchParams.get("resource_key");
    let can_manage=isAdmin(actor);
    if(key){
     if(!ResourceKey.safeParse(key).success)return denied("INVALID_RESOURCE_KEY");
     const resource=await resolveResource(db,key);
     if(!resource||!relevantNamespace(ns,resource))return denied("NOT_FOUND",404);
     can_manage=await canManageResource(db,actor,resource);
     if(id==="mine"&&!can_manage)return denied("OWNER_REQUIRED",403);
     const {data:links}=await db.from("community_showcase_resources").select("showcase_id").eq("resource_key",key).limit(100);
     const keys=[...new Set((links??[]).map(x=>x.showcase_id))];
     if(!keys.length)return answer({results:[],can_manage});
     q=q.in("id",keys);
    }
    const {data,error}=await q.order("created_at",{ascending:false}).limit(40);
    if(error)return denied("SHOWCASE_UNAVAILABLE",503);
    const visible=await enrich(db,(data??[]) as Item[]);
    return answer({results:visible.filter(Boolean),can_manage,note:"Projetos são demonstrações da comunidade, não provas automáticas de uso ou eficácia."});
   }
   if(id==="media"&&detail)return denied("NOT_FOUND",404);
   const item=await find(db,id);if(!item||item.status!=="approved"&&!owned(item,actor))return denied("NOT_FOUND",404);
   const {data:links}=await db.from("community_showcase_resources").select("resource_key").eq("showcase_id",item.id);
   const refs=await Promise.all((links??[]).map(async r=>await resolveResource(db,r.resource_key)));
   const populated=(await enrich(db,[item],true))[0];
   const can_edit=Boolean(actor&&owned(item,actor)&&await requireOwnedResource(db,actor,item.primary_resource_key));
   return answer({showcase:populated,resources:refs.filter(Boolean),can_edit});
  }
  if(!actor)return denied("AUTH_REQUIRED",401);
  if(req.method==="POST"&&!id){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=ShowcaseCreate.safeParse(input.value);if(!parsed.success)return denied("INVALID_SHOWCASE");
   const x=parsed.data;
   const keys=[...new Set(x.resource_keys)];
   if(keys.length!==x.resource_keys.length)return denied("DUPLICATE_SHOWCASE_RESOURCES");
   const primary=await requireOwnedResource(db,actor,x.primary_resource_key);
   if(!primary||!relevantNamespace(ns,primary))return denied("OWNER_REQUIRED",403);
   const resources=await Promise.all(keys.map(k=>k===primary.key?primary:resolveResource(db,k)));
   if(resources.some(r=>!r))return denied("RESOURCE_NOT_FOUND",404);
   const media=x.media;
   const {count}=await db.from("community_showcases").select("id",{count:"exact",head:true}).eq("owner_id",actor.id);
   if((count??0)>=100)return denied("SHOWCASE_QUOTA",409);
   const manifests:Media[]=[];
   const id=randomUUID(),saved:string[]=[];
   for(let i=0;i<media.length;i++){
    const file=media[i];
    if(!validShowcaseMedia(file))return denied("INVALID_MEDIA_SIGNATURE",415);
    const ext=file.mediaType==="image/png"?"png":file.mediaType==="image/jpeg"?"jpg":"mp4";
    const result=await auditCapabilityWithAntivirus([{path:"showcase-"+i+"."+ext,content:file.content,encoding:"base64",mediaType:file.mediaType}]);
    if(result.antivirus.status!=="clean"||result.status==="blocked")return denied("SHOWCASE_ANTIVIRUS_NOT_CLEAN",422);
    const bytes=Buffer.from(file.content,"base64");
    manifests.push({path:"showcases/"+actor.id+"/"+id+"/"+i+"."+ext,name:file.name,mediaType:file.mediaType,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")});
   }
   try{
    for(let i=0;i<media.length;i++){
     const blob=Buffer.from(media[i].content,"base64");
     const {error}=await db.storage.from(BUCKET).upload(manifests[i].path,blob,{upsert:false,contentType:media[i].mediaType});
     if(error)throw new Error("STORAGE_ERROR");
     saved.push(manifests[i].path);
    }
    const {error}=await db.from("community_showcases").insert({
     id,owner_id:actor.id,primary_resource_key:x.primary_resource_key,title:x.title,
     description:x.description,demo_url:x.demo_url??null,media_manifest:manifests,status:"pending",audit_status:"clean"
    });
    if(error)throw new Error("DATABASE_ERROR");
    const {error:linksError}=await db.from("community_showcase_resources").insert(keys.map(resource_key=>({showcase_id:id,resource_key})));
    if(linksError){await db.from("community_showcases").delete().eq("id",id);throw new Error("LINK_ERROR");}
    return answer({id,status:"pending",message:"Mídia auditada; Showcase aguarda aprovação humana antes de aparecer publicamente."},201);
   }catch{
    if(saved.length)await db.storage.from(BUCKET).remove(saved);
    return denied("SHOWCASE_SAVE_FAILED",503);
   }
  }
  if(id&&uuid.test(id)){
   const item=await find(db,id);if(!item)return denied("NOT_FOUND",404);
   if(req.method==="PATCH"){
    const input=await jsonInput(req);if("error" in input)return input.error!;
    if(isAdmin(actor)){
     const moderate=ShowcaseModerate.safeParse(input.value);
     if(moderate.success){
      if(moderate.data.status==="approved"&&item.audit_status!=="clean")return denied("SHOWCASE_NOT_CLEAN",422);
      const {error}=await db.from("community_showcases").update({status:moderate.data.status}).eq("id",id);
      return error?denied("SHOWCASE_MODERATION_FAILED",503):answer({id,status:moderate.data.status});
     }
    }
    if(!owned(item,actor)||!await requireOwnedResource(db,actor,item.primary_resource_key))return denied("FORBIDDEN",403);
    const parsed=z.object({title:z.string().trim().min(4).max(140).optional(),
      description:z.string().trim().min(15).max(4000).optional(),
      demo_url:z.string().url().startsWith("https://").max(2048).nullable().optional()
    }).strict().refine(x=>Object.keys(x).length>0).safeParse(input.value);
    if(!parsed.success)return denied("INVALID_SHOWCASE");
    const {error}=await db.from("community_showcases").update({...parsed.data,status:"pending"}).eq("id",id);
    return error?denied("SHOWCASE_UPDATE_FAILED",503):answer({updated:true,status:"pending"});
   }
   if(req.method==="DELETE"){
    if(!owned(item,actor))return denied("FORBIDDEN",403);
    const {error}=await db.from("community_showcases").delete().eq("id",id);
    if(error)return denied("SHOWCASE_DELETE_FAILED",503);
    if(item.media_manifest.length)await db.storage.from(BUCKET).remove(item.media_manifest.map(m=>m.path));
    return answer({deleted:true});
   }
  }
  return denied("NOT_FOUND",404);
 }catch{return denied("SHOWCASE_UNAVAILABLE",503);}
}
