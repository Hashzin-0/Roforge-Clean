import {auditPublication,reviewDisposition} from "@/lib/capabilities/publication-audit";
import {endpointFile,type PublicationKind} from "@/lib/capabilities/publication-format";
import {restrictWrite,restrictPublication} from "./security-access";
import {createHash,randomUUID} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {z} from "zod";
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from "@/lib/supabase/config";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey,readBoundedJson} from "@/lib/server/request-guard";
import {ThreadInput,ThreadStatusInput,ThreadReplyInput,FollowInput,WatchInput,VersionUploadInput,SupportStatusInput} from "@/lib/community/schema";

type Namespace="v1"|"v3"|"v3.5";
type DB=SupabaseClient;
type Actor={id:string;app_metadata:Record<string,unknown>};
const BUCKET="roforge-community-private";
const send=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const fail=(error:string,status=400)=>send({error},status);
const admin=(actor:Actor|null)=>actor?.app_metadata?.roforge_role==="admin";
const allowed=(namespace:Namespace,kind:string)=>namespace==="v3"?kind!=="asset":namespace==="v3.5"?kind==="asset":false;
function dbAdmin():DB|null{
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 return key?createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
}
async function authenticated(req:NextRequest):Promise<Actor|null>{
 const token=(req.headers.get("authorization")??"").match(/^Bearer ([-_A-Za-z0-9.]+)$/i)?.[1];
 if(!token)return null;
 const client=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await client.auth.getUser(token);
 return error||!data.user?null:{id:data.user.id,app_metadata:data.user.app_metadata??{}};
}
async function payload(req:NextRequest){
 const result=await readBoundedJson(req,6_000_000);
 return result.ok?{data:result.data}:{error:result.response};
}
const throttled=(req:NextRequest)=>!checkRateLimit("community-social:"+getRateLimitKey(req),35,60_000).allowed;
async function publicEntry(db:DB,id:string,namespace:Namespace){
 if(!z.string().uuid().safeParse(id).success)return null;
 const {data}=await db.from("community_submissions").select("id,owner_id,storage_owner_id,kind,status,title,version,support_status,availability").eq("id",id).maybeSingle();
 return data&&allowed(namespace,data.kind)&&data.status==="approved"?data:null;
}
async function authorMap(db:DB,ids:string[]){
 const unique=[...new Set(ids)].filter(Boolean);
 if(!unique.length)return {} as Record<string,{username:string;display_name:string}>;
 const {data}=await db.from("profiles").select("id,username,display_name").in("id",unique);
 return Object.fromEntries((data??[]).map(p=>[p.id,{username:p.username,display_name:p.display_name}])) as Record<string,{username:string;display_name:string}>;
}
const isUUID=(v:string)=>z.string().uuid().safeParse(v).success;
function statusGroup(group:string){
 return group==="pendentes"?["unseen","seen"]:group==="andamento"?["analyzing","in_progress"]:group==="finalizados"?["completed","rejected","duplicate"]:null;
}
async function newRelease(req:NextRequest,db:DB,actor:Actor,namespace:Namespace){
 const decoded=await payload(req);if("error" in decoded)return decoded.error!;
 const result=VersionUploadInput.safeParse(decoded.data);if(!result.success)return fail("INVALID_VERSION");
 const input=result.data;
 const restriction=await restrictPublication(db,actor.id);if(restriction)return restriction;
 const entry=await publicEntry(db,input.submission_id,namespace);
 if(!entry)return fail("NOT_FOUND",404);
 if(entry.owner_id!==actor.id)return fail("FORBIDDEN",403);
 if(input.endpoint_url){
  if(entry.kind!=="mcp")return fail("INVALID_MCP_ENDPOINT");
  try{input.files=[endpointFile(input.endpoint_url)];}catch{return fail("INVALID_MCP_ENDPOINT");}
 }
 if(input.version===entry.version)return fail("VERSION_ALREADY_CURRENT",409);
 const {data:dup}=await db.from("community_versions").select("id").eq("submission_id",entry.id).eq("version",input.version).maybeSingle();
 if(dup)return fail("VERSION_ALREADY_EXISTS",409);
 let audit;
 try{audit=await auditPublication(entry.kind as PublicationKind,input.files);}
 catch{return fail("UNINSPECTABLE_VERSION",415);}
 const status=audit.status==="blocked"?"blocked":"review";
 const id=randomUUID();
 const prefix="versions/"+id;
 const ordered=[...input.files].sort((a,b)=>a.path.localeCompare(b.path));
 const hash=createHash("sha256");
 const manifest=ordered.map(f=>{
  const contents=Buffer.from(f.content,f.encoding==="base64"?"base64":"utf8");
  hash.update(f.path);hash.update("\0");hash.update(contents);hash.update("\0");
  return {path:f.path,bytes:contents.length,sha256:createHash("sha256").update(contents).digest("hex")};
 });
 const summary={findings:audit.findings,antivirus:audit.antivirus,disclaimer:audit.disclaimer,format:audit.format};
 const stored:string[]=[];
 {
  for(const f of input.files){
   const dest=actor.id+"/"+entry.id+"/"+prefix+"/"+f.path;
   const up=await db.storage.from(BUCKET).upload(dest,Buffer.from(f.content,f.encoding==="base64"?"base64":"utf8"),{upsert:false,contentType:"application/octet-stream"});
   if(up.error){if(stored.length)await db.storage.from(BUCKET).remove(stored);return fail("VERSION_UPLOAD_FAILED",503);}
   stored.push(dest);
  }
 }
 const {error:insertError}=await db.from("community_versions").insert({
  id,submission_id:entry.id,owner_id:actor.id,version:input.version,changelog:input.changelog,
  status,audit_status:audit.status,audit_summary:summary,file_manifest:manifest,
  content_sha256:hash.digest("hex"),storage_prefix:prefix
 });
 if(insertError){if(stored.length)await db.storage.from(BUCKET).remove(stored);return fail(insertError.code==="23505"?"VERSION_ALREADY_EXISTS":"VERSION_SAVE_FAILED",insertError.code==="23505"?409:503);}
 const disposition=reviewDisposition(audit.findings);
 if(status==="blocked"||disposition.hold){
  const {error}=await db.rpc("security_record_version_review",{p_version:id,p_user:actor.id,
   p_reason:!audit.format.ok?"Cabeçalho de versão não suportado.":disposition.lock?"Assinatura de malware detectada.":"Indicadores de segurança exigem revisão.",
   p_hold:disposition.hold,p_lock:disposition.lock});
  if(error)return fail("SECURITY_REVIEW_RECORD_FAILED",503);
 }
 const clean=status!=="blocked"&&audit.status==="no-static-indicators"&&audit.antivirus.status==="clean";
 if(clean){
  const {error:activationError}=await db.rpc("community_activate_version",{p_version_id:id});
  if(activationError)return send({id,status:"review",audit_status:audit.status,message:"Arquivos auditados, mas a ativação ficou pendente."},202);
 }
 return send({id,status:clean?"approved":status,audit_status:audit.status,format:audit.format,antivirus:audit.antivirus,message:clean?"Nova versão publicada.":"Aguardando auditoria limpa e aprovação."},201);
}
export async function handleCommunitySocial(req:NextRequest,namespace:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id,detail]=path;
 if(!["threads","thread","thread-replies","request-votes","follows","notifications","watches","versions","support"].includes(area))return null;
 if(namespace==="v1"&&!["follows","notifications"].includes(area))return fail("NOT_FOUND",404);
 if(namespace!=="v1"&&["follows","notifications"].includes(area))return fail("NOT_FOUND",404);
 const db=dbAdmin();if(!db)return fail("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 const method=req.method;
 try{
  const actor=await authenticated(req);
  if(actor&&method!=="GET"){
   const restriction=await restrictWrite(db,actor.id);if(restriction)return restriction;
  }
  if(method==="GET"){
   if(area==="follows"){
    if(id){
     if(!isUUID(id))return fail("INVALID_AUTHOR");
     const {count}=await db.from("community_author_follows").select("follower_id",{count:"exact",head:true}).eq("author_id",id);
     const {data:following}=actor?await db.from("community_author_follows").select("categories").eq("author_id",id).eq("follower_id",actor.id).maybeSingle():{data:null};
     return send({followers:count??0,following:Boolean(following),categories:following?.categories??[]});
    }
    if(!actor)return fail("AUTH_REQUIRED",401);
    const {data}=await db.from("community_author_follows").select("author_id,categories,created_at").eq("follower_id",actor.id).order("created_at",{ascending:false}).limit(100);
    return send({results:data??[]});
   }
   if(area==="notifications"){
    if(!actor)return fail("AUTH_REQUIRED",401);
    if(id&&!isUUID(id))return fail("INVALID_NOTIFICATION");
    const countOnly=!id&&req.nextUrl.searchParams.get("count_only")==="1";
    const rowsOnly=Boolean(id)||req.nextUrl.searchParams.get("rows_only")==="1";
    if(countOnly&&rowsOnly)return fail("INVALID_NOTIFICATION_QUERY");
    const limit=Math.min(100,Math.max(1,Math.trunc(Number(req.nextUrl.searchParams.get("limit")??30)||30)));
    let list=db.from("community_notifications").select("id,submission_id,kind,title,body,created_at,read_at,target_url")
     .eq("recipient_id",actor.id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(id?1:limit);
    if(id)list=list.eq("id",id);
    const [items,unread]=await Promise.all([
     countOnly?null:list,
     rowsOnly?null:db.from("community_notifications").select("id",{head:true,count:"exact"})
      .eq("recipient_id",actor.id).is("read_at",null)
    ]);
    if(items?.error||unread?.error)return fail("NOTIFICATIONS_UNAVAILABLE",503);
    const data=items?.data??[];
    if(id&&!data.length)return fail("NOT_FOUND",404);
    const ids=[...new Set(data.map(n=>n.submission_id).filter((n):n is string=>typeof n==="string"))];
    const {data:resources}=ids.length?await db.from("community_submissions").select("id,kind").in("id",ids):{data:[] as Array<{id:string;kind:string}>};
    const kinds=new Map((resources??[]).map(r=>[r.id,r.kind]));
    const results=data.map(n=>({...n,namespace:kinds.get(n.submission_id)==="asset"?"v3.5":"v3"}));
    return send(id?{result:results[0]}:{results,...(rowsOnly?{}:{unread:unread?.count??0})});
   }
   if(area==="watches"){
    if(!actor)return fail("AUTH_REQUIRED",401);
    if(id){
     const entry=await publicEntry(db,id,namespace);if(!entry)return fail("NOT_FOUND",404);
     const {data}=await db.from("community_submission_watches").select("on_release,on_security,on_support,on_discussion,on_request").eq("watcher_id",actor.id).eq("submission_id",id).maybeSingle();
     return send({watching:Boolean(data),preferences:data});
    }
    const {data}=await db.from("community_submission_watches").select("submission_id,on_release,on_security,on_support,on_discussion,on_request").eq("watcher_id",actor.id).limit(100);
    return send({results:(data??[])});
   }
   if(area==="threads"&&id){
    const entry=await publicEntry(db,id,namespace);if(!entry)return fail("NOT_FOUND",404);
    const kind=req.nextUrl.searchParams.get("kind");
    if(kind!=="request"&&kind!=="discussion")return fail("INVALID_KIND");
    let q=db.from("community_threads").select("id,author_id,kind,title,body,status,created_at,updated_at").eq("submission_id",id).eq("kind",kind);
    if(kind==="request"){
     const group=req.nextUrl.searchParams.get("group")??"pendentes";
     const statuses=statusGroup(group);if(!statuses)return fail("INVALID_GROUP");
     q=q.in("status",statuses);
    }else{
     const filter=req.nextUrl.searchParams.get("status");
     if(filter==="open"||filter==="closed")q=q.eq("status",filter);
    }
    const {data,error}=await q.order("created_at",{ascending:false}).limit(100);
    if(error)return fail("THREAD_QUERY_FAILED",503);
    const rows=data??[];
    const users=await authorMap(db,rows.map(t=>t.author_id));
    const votes=kind==="request"&&rows.length?(await db.from("community_request_votes").select("thread_id").in("thread_id",rows.map(t=>t.id))).data??[]:[];
    const score:Record<string,number>={};
    for(const v of votes)score[v.thread_id]=(score[v.thread_id]??0)+1;
    return send({results:rows.map(t=>({...t,author:users[t.author_id]??null,votes:score[t.id]??0})),group:kind==="request"?req.nextUrl.searchParams.get("group")??"pendentes":null});
   }
   if(area==="thread"&&id){
    if(!isUUID(id))return fail("NOT_FOUND",404);
    const {data:thread}=await db.from("community_threads").select("id,submission_id,author_id,kind,title,body,status,created_at,updated_at").eq("id",id).maybeSingle();
    if(!thread||!await publicEntry(db,thread.submission_id,namespace))return fail("NOT_FOUND",404);
    const {data:replies}=await db.from("community_thread_replies").select("id,author_id,body,created_at").eq("thread_id",id).order("created_at",{ascending:true}).limit(200);
    const users=await authorMap(db,[thread.author_id,...(replies??[]).map(r=>r.author_id)]);
    const {count}=await db.from("community_request_votes").select("user_id",{head:true,count:"exact"}).eq("thread_id",id);
    return send({thread:{...thread,author:users[thread.author_id]??null,votes:count??0},replies:(replies??[]).map(r=>({...r,author:users[r.author_id]??null}))});
   }
   if(area==="versions"&&id){
    const entry=await publicEntry(db,id,namespace);if(!entry)return fail("NOT_FOUND",404);
    if(detail==="download"){
     if(entry.availability!=="available")return fail("NOT_RELEASED",423);
     const name=req.nextUrl.searchParams.get("version")??"";
     const filename=req.nextUrl.searchParams.get("path")??"";
     const {data:version}=await db.from("community_versions").select("file_manifest,storage_prefix,status,owner_id").eq("submission_id",id).eq("version",name).maybeSingle();
     if(!version||version.status!=="approved")return fail("NOT_FOUND",404);
     if(!(version.file_manifest as Array<{path:string}>).some(f=>f.path===filename))return fail("NOT_FOUND",404);
     const storagePath=(entry.storage_owner_id??version.owner_id)+"/"+id+"/"+version.storage_prefix+"/"+filename;
     const {data,error}=await db.storage.from(BUCKET).createSignedUrl(storagePath,60,{download:filename.split("/").pop()||"release"});
     return error||!data?fail("FILE_UNAVAILABLE",503):send({url:data.signedUrl,expires_in:60});
    }
    let query=db.from("community_versions").select("id,version,changelog,status,audit_status,file_manifest,created_at,published_at").eq("submission_id",id);
    if(actor?.id!==entry.owner_id&&!admin(actor))query=query.eq("status","approved");
    const {data}=await query.order("created_at",{ascending:false}).limit(100);
    return send({current_version:entry.version,results:data??[]});
   }
   return fail("NOT_FOUND",404);
  }
  if(!actor)return fail("AUTH_REQUIRED",401);
  if(throttled(req))return fail("RATE_LIMITED",429);
  if(area==="follows"&&id&&["PUT","DELETE"].includes(method)){
   if(!isUUID(id)||id===actor.id)return fail("INVALID_AUTHOR");
   if(method==="DELETE"){
    const {error}=await db.from("community_author_follows").delete().eq("follower_id",actor.id).eq("author_id",id);
    return error?fail("UNFOLLOW_FAILED",503):send({following:false});
   }
   const parsed=FollowInput.safeParse((await payload(req)).data);
   if(!parsed.success)return fail("INVALID_FOLLOW");
   const {data:profile}=await db.from("profiles").select("id").eq("id",id).maybeSingle();
   if(!profile)return fail("AUTHOR_NOT_FOUND",404);
   const {error}=await db.from("community_author_follows").upsert({follower_id:actor.id,author_id:id,categories:parsed.data.categories},{onConflict:"follower_id,author_id"});
   return error?fail("FOLLOW_FAILED",503):send({following:true,categories:parsed.data.categories});
  }
  if(area==="notifications"){
   if(method==="PATCH"&&id){
    if(!isUUID(id))return fail("INVALID_NOTIFICATION");
    const {data,error}=await db.from("community_notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("recipient_id",actor.id).select("id,read_at").maybeSingle();
    return error?fail("NOTIFICATION_UPDATE_FAILED",503):data?send({read:true,read_at:data.read_at}):fail("NOT_FOUND",404);
   }
   if(method==="POST"&&id==="read-all"){
    const read_at=new Date().toISOString();
    const {error}=await db.from("community_notifications").update({read_at}).eq("recipient_id",actor.id).is("read_at",null);
    return error?fail("NOTIFICATION_UPDATE_FAILED",503):send({read_all:true,read_at});
   }
  }
  if(namespace==="v1")return fail("NOT_FOUND",404);
  if(area==="watches"&&["PUT","DELETE"].includes(method)){
   const decoded=await payload(req);if("error" in decoded)return decoded.error!;
   const parsed=WatchInput.safeParse(decoded.data);if(!parsed.success)return fail("INVALID_WATCH");
   const entry=await publicEntry(db,parsed.data.submission_id,namespace);if(!entry)return fail("NOT_FOUND",404);
   if(method==="DELETE"){
    const {error}=await db.from("community_submission_watches").delete().eq("watcher_id",actor.id).eq("submission_id",entry.id);
    return error?fail("UNWATCH_FAILED",503):send({watching:false});
   }
   const {error}=await db.from("community_submission_watches").upsert({watcher_id:actor.id,...parsed.data},{onConflict:"watcher_id,submission_id"});
   return error?fail("WATCH_FAILED",503):send({watching:true});
  }
  if(area==="threads"&&method==="POST"&&!id){
   const decoded=await payload(req);if("error" in decoded)return decoded.error!;
   const parsed=ThreadInput.safeParse(decoded.data);if(!parsed.success)return fail("INVALID_THREAD");
   const entry=await publicEntry(db,parsed.data.submission_id,namespace);if(!entry)return fail("NOT_FOUND",404);
   const {data,error}=await db.from("community_threads").insert({
    ...parsed.data,author_id:actor.id,status:parsed.data.kind==="request"?"unseen":"open"
   }).select("id,status").single();
   return error?fail("THREAD_SAVE_FAILED",503):send(data,201);
  }
  if(area==="thread"&&id&&detail==="seen"&&method==="POST"){
   const {data:thread}=await db.from("community_threads").select("submission_id,kind,status").eq("id",id).maybeSingle();
   if(!thread)return fail("NOT_FOUND",404);
   const parent=await publicEntry(db,thread.submission_id,namespace);
   if(!parent)return fail("NOT_FOUND",404);
   if(parent.owner_id!==actor.id&&!admin(actor))return fail("FORBIDDEN",403);
   if(thread.kind!=="request")return fail("NOT_A_REQUEST",409);
   if(thread.status==="unseen"){
    const {error}=await db.from("community_threads").update({status:"seen"}).eq("id",id).eq("status","unseen");
    if(error)return fail("THREAD_UPDATE_FAILED",503);
   }
   return send({status:thread.status==="unseen"?"seen":thread.status});
  }
  if(area==="thread"&&id&&method==="PATCH"){
   const decoded=await payload(req);if("error" in decoded)return decoded.error!;
   const parsed=ThreadStatusInput.safeParse(decoded.data);if(!parsed.success)return fail("INVALID_THREAD_STATUS");
   const {data:thread}=await db.from("community_threads").select("id,submission_id,author_id,kind,status").eq("id",id).maybeSingle();
   if(!thread)return fail("NOT_FOUND",404);
   const entry=await publicEntry(db,thread.submission_id,namespace);if(!entry)return fail("NOT_FOUND",404);
   if(!admin(actor)&&entry.owner_id!==actor.id&&!(thread.kind==="discussion"&&thread.author_id===actor.id))return fail("FORBIDDEN",403);
   if(thread.kind==="request"&&!(["unseen","seen","analyzing","in_progress","completed","rejected","duplicate"] as string[]).includes(parsed.data.status))return fail("INVALID_REQUEST_STATUS");
   if(thread.kind==="discussion"&&!(["open","closed"] as string[]).includes(parsed.data.status))return fail("INVALID_DISCUSSION_STATUS");
   const {error}=await db.from("community_threads").update({status:parsed.data.status}).eq("id",id);
   return error?fail("THREAD_UPDATE_FAILED",503):send({id,status:parsed.data.status});
  }
  if(area==="thread-replies"&&method==="POST"){
   const decoded=await payload(req);if("error" in decoded)return decoded.error!;
   const parsed=ThreadReplyInput.safeParse(decoded.data);if(!parsed.success)return fail("INVALID_REPLY");
   const {data:thread}=await db.from("community_threads").select("submission_id,kind,status").eq("id",parsed.data.thread_id).maybeSingle();
   if(!thread||!await publicEntry(db,thread.submission_id,namespace))return fail("NOT_FOUND",404);
   if(thread.kind==="discussion"&&thread.status==="closed")return fail("DISCUSSION_CLOSED",409);
   const {data,error}=await db.from("community_thread_replies").insert({...parsed.data,author_id:actor.id}).select("id").single();
   return error?fail("REPLY_SAVE_FAILED",503):send({id:data.id},201);
  }
  if(area==="request-votes"&&["PUT","DELETE"].includes(method)){
   const decoded=await payload(req);if("error" in decoded)return decoded.error!;
   const parsed=z.object({thread_id:z.string().uuid()}).strict().safeParse(decoded.data);if(!parsed.success)return fail("INVALID_VOTE");
   const {data:thread}=await db.from("community_threads").select("kind,submission_id").eq("id",parsed.data.thread_id).maybeSingle();
   if(!thread||thread.kind!=="request"||!await publicEntry(db,thread.submission_id,namespace))return fail("NOT_FOUND",404);
   if(method==="PUT"){
    const {error}=await db.from("community_request_votes").upsert({...parsed.data,user_id:actor.id},{onConflict:"thread_id,user_id",ignoreDuplicates:true});
    return error?fail("VOTE_FAILED",503):send({active:true});
   }
   const {error}=await db.from("community_request_votes").delete().eq("thread_id",parsed.data.thread_id).eq("user_id",actor.id);
   return error?fail("VOTE_FAILED",503):send({active:false});
  }
  if(area==="versions"&&method==="POST"&&!id)return newRelease(req,db,actor,namespace);
  if(area==="support"&&id&&method==="PATCH"){
   const entry=await publicEntry(db,id,namespace);if(!entry)return fail("NOT_FOUND",404);
   if(entry.owner_id!==actor.id&&!admin(actor))return fail("FORBIDDEN",403);
   const decoded=await payload(req);if("error" in decoded)return decoded.error!;
   const parsed=SupportStatusInput.safeParse(decoded.data);if(!parsed.success)return fail("INVALID_SUPPORT");
   const {error}=await db.from("community_submissions").update({support_status:parsed.data.status}).eq("id",id);
   return error?fail("SUPPORT_UPDATE_FAILED",503):send({support_status:parsed.data.status});
  }
  return fail("NOT_FOUND",404);
 }catch(err){
  console.error("Community social API",err instanceof Error?err.message:"unknown");
  return fail("COMMUNITY_SOCIAL_ERROR",503);
 }
}
