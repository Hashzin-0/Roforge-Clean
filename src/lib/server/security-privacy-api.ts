import {invalidateCommunityCatalog} from "./catalog-cache-invalidation";
import {restrictWrite} from "./security-access";
import {createHash,randomBytes,timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {answer,denied,jsonInput,type DB} from "@/lib/server/community-phase4-core";
import {actorFrom} from "@/lib/server/community-phase4-core";
const BUCKET="roforge-community-private";
const POLICY_VERSION="2026-12-13";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const cleanPaths=async(db:DB,prefix:string):Promise<string[]>=>{
 const queue=[prefix],files:string[]=[];
 while(queue.length){
  if(queue.length+files.length>15000)throw new Error("TOO_MANY_STORAGE_OBJECTS");
  const current=queue.shift()!;
  let offset=0;
  for(;;){
   const {data,error}=await db.storage.from(BUCKET).list(current,{limit:1000,offset});
   if(error)throw error;
   for(const item of data??[]){
    const path=current+"/"+item.name;
    if(item.id)files.push(path);else queue.push(path);
   }
   if((data??[]).length<1000)break;
   offset+=1000;
   if(offset>=15000)throw new Error("TOO_MANY_STORAGE_OBJECTS");
  }
 }
 return files;
};
async function readAllForExport(db:DB,table:string,fields:string,column:string,id:string){
 const out:Record<string,unknown>[]=[];
 for(let offset=0;offset<=100000;offset+=1000){
  const {data,error}=await db.from(table).select(fields).eq(column,id).range(offset,offset+999);
  if(error)throw new Error("DATA_EXPORT_QUERY_FAILED");
  out.push(...((data??[]) as unknown as Record<string,unknown>[]));
  if((data??[]).length<1000)return out;
 }
 throw new Error("DATA_EXPORT_TOO_LARGE");
}
async function ownedData(db:DB,id:string){
 const [auth,profile,preferences,submissions,reviews,comments,collections,showcases,projects]=await Promise.all([
  db.auth.admin.getUserById(id),
  db.from("profiles").select("username,display_name,bio,links,avatar_url,banner_url,created_at").eq("id",id).maybeSingle(),
  db.from("user_privacy_choices").select("analytics,personalization,policy_version,terms_version,consented_at,updated_at").eq("user_id",id).maybeSingle(),
  readAllForExport(db,"community_submissions","id,kind,slug,title,description,license,version,status,source_url,created_at","owner_id",id),
  readAllForExport(db,"community_reviews","submission_id,rating,commentary,created_at,status","user_id",id),
  readAllForExport(db,"community_comments","submission_id,body,created_at","user_id",id),
  readAllForExport(db,"community_collections","id,title,description,visibility,created_at","owner_id",id),
  readAllForExport(db,"community_showcases","id,title,description,status,created_at","owner_id",id),
  readAllForExport(db,"ui_projects","id,name,document_json,created_at","owner_id",id)
 ]);
 if(auth.error||!auth.data.user)throw new Error("DATA_EXPORT_AUTH_UNAVAILABLE");
 const identity=auth.data.user;
 return {auth:{id:identity.id,email:identity.email??null,created_at:identity.created_at,last_sign_in_at:identity.last_sign_in_at??null},
 profile:profile.data??null,preferences:preferences.data??null,submissions,reviews,
 comments,collections,showcases,projects,
 notice:"Exportação de dados de conta; conteúdos disponibilizados publicamente e cópias legitimamente obtidas por terceiros podem persistir após revogação, sujeitos aos direitos do titular."};
}
async function eraseAccount(db:DB,id:string,erasePublic:boolean):Promise<void>{
 const [sub,versions,show,collections]=await Promise.all([
  db.from("community_submissions").select("id,status,owner_id,current_storage_prefix,file_manifest").eq("owner_id",id).limit(3000),
  db.from("community_versions").select("id,submission_id,status,storage_prefix,file_manifest").eq("owner_id",id).limit(3000),
  db.from("community_showcases").select("id,status,media_manifest").eq("owner_id",id).limit(3000),
  db.from("community_collections").select("id,visibility").eq("owner_id",id).limit(3000)
 ]);
 if(sub.error||versions.error||show.error||collections.error)throw new Error("ACCOUNT_DATA_UNAVAILABLE");
 if([sub.data,versions.data,show.data,collections.data].some(x=>(x??[]).length>=3000))throw new Error("ACCOUNT_DATA_LIMIT");
 const keepResources=new Set((sub.data??[]).filter(x=>x.status==="approved"&&!erasePublic).map(x=>x.id));
 // A signed resource prefix is an opaque storage locator, not a public author ID; never expose it in catalog JSON.
 const removeSub=(sub.data??[]).filter(x=>!keepResources.has(x.id)).map(x=>x.id);
 const removeVersions=(versions.data??[]).filter(v=>!keepResources.has(v.submission_id)||v.status!=="approved").map(v=>v.id);
 const keepPaths=new Set<string>();
 for(const entry of sub.data??[]){
  if(!keepResources.has(entry.id))continue;
  for(const file of entry.file_manifest??[])keepPaths.add(id+"/"+entry.id+"/"+(entry.current_storage_prefix??"package")+"/"+file.path);
 }
 for(const v of versions.data??[]){
  if(removeVersions.includes(v.id))continue;
  for(const file of v.file_manifest??[])keepPaths.add(id+"/"+v.submission_id+"/"+v.storage_prefix+"/"+file.path);
 }
 for(const item of show.data??[]){
  if(item.status!=="approved"||erasePublic)continue;
  for(const file of item.media_manifest??[])keepPaths.add(file.path);
 }
 // Remove personal private media before irreversibly deleting Auth identity.
 const objects=[...await cleanPaths(db,id),...await cleanPaths(db,"showcases/"+id)];
 // Protect retained public files without retaining the user's interactive Auth identity.
 // All non-public folders, evidence attachments and rejected releases are erased.
 const removal=[...new Set(objects)].filter(path=>!keepPaths.has(path));
 for(let offset=0;offset<removal.length;offset+=100){
  const {error}=await db.storage.from(BUCKET).remove(removal.slice(offset,offset+100));
  if(error)throw new Error("ACCOUNT_MEDIA_ERASURE_FAILED");
 }
 for(const part of [removeVersions,removeSub]){
  if(!part.length)continue;
  const table=part===removeVersions?"community_versions":"community_submissions";
  const {error}=await db.from(table).delete().in("id",part);
  if(error)throw new Error("ACCOUNT_CONTENT_ERASURE_FAILED");
 }
 const removeShow=(show.data??[]).filter(x=>x.status!=="approved"||erasePublic).map(x=>x.id);
 if(removeShow.length){
  const {error}=await db.from("community_showcases").delete().in("id",removeShow);
  if(error)throw new Error("ACCOUNT_SHOWCASE_ERASURE_FAILED");
 }
 const removeCollections=(collections.data??[]).filter(x=>x.visibility!=="public"||erasePublic).map(x=>x.id);
 if(removeCollections.length){
  const {error}=await db.from("community_collections").delete().in("id",removeCollections);
  if(error)throw new Error("ACCOUNT_COLLECTION_ERASURE_FAILED");
 }
 // Reviews may include images or personal narratives; erase instead of retaining identity.
 for(const [table,column] of [["community_reviews","user_id"],["security_appeals","author_id"],["security_behavior_events","actor_id"],["privacy_rights_requests","user_id"]] as const){
  const {error}=await db.from(table).delete().eq(column,id);
  if(error)throw new Error("ACCOUNT_PRIVATE_ERASURE_FAILED");
 }
 const {error:privacyError}=await db.from("security_penalties").update({reason:"Registro administrativo anonimizado após exclusão da conta."}).eq("user_id",id);
 if(privacyError)throw new Error("ACCOUNT_PENALTY_ANONYMIZATION_FAILED");
 // Delete database-owned content first; do not claim fully transactional erasure across Auth and Storage.
 // Only report success after Auth deletion and an anonymous receipt.
 const {error:deleteError}=await db.auth.admin.deleteUser(id);
 if(deleteError)throw new Error("ACCOUNT_AUTH_ERASURE_FAILED");
 // Erasure may remove public attribution and votes in multiple kinds.
 invalidateCommunityCatalog();
 const {error:receiptError}=await db.from("privacy_erasure_receipts").insert({scope:erasePublic?"all_author_owned_data":"account_private_and_anonymized_public"});
 if(receiptError)throw new Error("ACCOUNT_RECEIPT_FAILED");
}
export async function handlePrivacy(req:NextRequest,db:DB,path:string[]):Promise<NextResponse>{
 const [area]=path;
 const actor=await actorFrom(req);
 if(!actor)return denied("AUTH_REQUIRED",401);
 try{
  if(req.method==="GET"&&area==="choices"){
   const {data}=await db.from("user_privacy_choices").select("analytics,personalization,policy_version,terms_version,consented_at,updated_at").eq("user_id",actor.id).maybeSingle();
   return answer({choices:data??{analytics:false,personalization:false,policy_version:POLICY_VERSION,terms_version:null}});
  }
  if(req.method==="PUT"&&area==="choices"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({analytics:z.boolean(),personalization:z.boolean()}).strict().safeParse(input.value);
   if(!parsed.success)return denied("INVALID_PRIVACY_CHOICES");
   const {error}=await db.from("user_privacy_choices").upsert({
    user_id:actor.id,...parsed.data,policy_version:POLICY_VERSION,consented_at:new Date().toISOString(),updated_at:new Date().toISOString()
   },{onConflict:"user_id"});
   return error?denied("PRIVACY_SAVE_FAILED",503):answer({saved:true,choices:parsed.data});
  }
  if(req.method==="POST"&&area==="terms"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({accepted:z.literal(true)}).strict().safeParse(input.value);
   if(!parsed.success)return denied("TERMS_ACCEPTANCE_REQUIRED");
   const {error}=await db.from("user_privacy_choices").upsert({
    user_id:actor.id,terms_version:POLICY_VERSION,updated_at:new Date().toISOString()
   },{onConflict:"user_id"});
   return error?denied("TERMS_SAVE_FAILED",503):answer({accepted:true,version:POLICY_VERSION});
  }
  if(area==="rights"){
   if(req.method==="GET"&&path[1]==="all"){
    if(actor.app_metadata?.roforge_role!=="admin")return denied("FORBIDDEN",403);
    if(await restrictWrite(db,actor.id))return denied("FORBIDDEN",403);
    const {data,error}=await db.from("privacy_rights_requests").select("id,user_id,kind,message,status,reply,created_at").order("created_at",{ascending:false}).limit(100);
    return error?denied("PRIVACY_RIGHTS_UNAVAILABLE",503):answer({results:data??[]});
   }
   if(req.method==="GET"&&!path[1]){
    const {data,error}=await db.from("privacy_rights_requests").select("id,kind,message,status,reply,created_at").eq("user_id",actor.id).order("created_at",{ascending:false}).limit(100);
    return error?denied("PRIVACY_RIGHTS_UNAVAILABLE",503):answer({results:data??[]});
   }
   if(req.method==="POST"&&!path[1]){
    const input=await jsonInput(req);if("error" in input)return input.error!;
    const parsed=z.object({kind:z.enum(["access","correction","portability","opposition","erasure","review","other"]),message:z.string().trim().min(10).max(4000)}).strict().safeParse(input.value);
    if(!parsed.success)return denied("INVALID_RIGHTS_REQUEST");
    const {count}=await db.from("privacy_rights_requests").select("id",{count:"exact",head:true}).eq("user_id",actor.id).eq("status","pending");
    if((count??0)>=5)return denied("PENDING_REQUESTS_LIMIT",409);
    const {data,error}=await db.from("privacy_rights_requests").insert({user_id:actor.id,...parsed.data}).select("id,status").single();
    return error?denied("RIGHTS_REQUEST_FAILED",503):answer({request:data},201);
   }
   if(req.method==="PATCH"&&path[1]){
    if(actor.app_metadata?.roforge_role!=="admin")return denied("FORBIDDEN",403);
    if(await restrictWrite(db,actor.id))return denied("FORBIDDEN",403);
    const input=await jsonInput(req);if("error" in input)return input.error!;
    const parsed=z.object({status:z.enum(["processing","fulfilled","rejected"]),reply:z.string().trim().min(10).max(3000)}).strict().safeParse(input.value);
    if(!parsed.success)return denied("INVALID_RIGHTS_RESOLUTION");
    const {error}=await db.from("privacy_rights_requests").update({...parsed.data,resolved_at:new Date().toISOString()}).eq("id",path[1]);
    return error?denied("RIGHTS_RESOLUTION_FAILED",503):answer({updated:true});
   }
   return denied("METHOD_NOT_ALLOWED",405);
  }
  if(req.method==="GET"&&area==="export"){
   const data=await ownedData(db,actor.id);
   return answer({...data,exported_at:new Date().toISOString()});
  }
  if(req.method==="POST"&&area==="delete-challenge"){
   const token=randomBytes(16).toString("hex");
   const {error}=await db.from("privacy_deletion_challenges").upsert({
    user_id:actor.id,token_digest:hash(token),expires_at:new Date(Date.now()+10*60_000).toISOString()
   },{onConflict:"user_id"});
   return error?denied("DELETE_CHALLENGE_FAILED",503):answer({
    challenge:token,expires_in_seconds:600,
    warning:"Exclusão permanente da conta, projetos privados e dados pessoais. Conteúdos públicos previamente publicados poderão permanecer sem atribuição pessoal, conforme sua escolha."});
  }
  if(req.method==="DELETE"&&area==="account"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({confirmation:z.literal("EXCLUIR MINHA CONTA"),challenge:z.string().regex(/^[a-f0-9]{32}$/),
    remove_public_content:z.boolean()}).strict().safeParse(input.value);
   if(!parsed.success)return denied("INVALID_DELETE_CONFIRMATION");
   const {data:challenge}=await db.from("privacy_deletion_challenges").select("token_digest,expires_at").eq("user_id",actor.id).maybeSingle();
   if(!challenge||Date.parse(challenge.expires_at)<Date.now())return denied("DELETE_CHALLENGE_EXPIRED",409);
   const actual=Buffer.from(hash(parsed.data.challenge),"hex"),expected=Buffer.from(challenge.token_digest,"hex");
   if(!timingSafeEqual(actual,expected))return denied("INVALID_DELETE_CHALLENGE",403);
   await eraseAccount(db,actor.id,parsed.data.remove_public_content);
   return answer({deleted:true,scope:parsed.data.remove_public_content?"full_author_content":"anonymized_public_content_retained"});
  }
  return denied("NOT_FOUND",404);
 }catch(error){
  return denied(error instanceof Error&&/^ACCOUNT_/.test(error.message)?error.message:"PRIVACY_OPERATION_FAILED",503);
 }
}
