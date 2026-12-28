import {auditPublication,reviewDisposition} from "@/lib/capabilities/publication-audit";
import {endpointFile} from "@/lib/capabilities/publication-format";
import {canApproveAudit} from "@/lib/capabilities/audit-approval";
import {createHash} from "node:crypto";
import {handleCommunitySocial} from "./community-social-api";
import {handleCatalogHype} from "./catalog-hype-api";
import {readResourceHypeCount} from "./read-resource-hype-count";
import {handleCommunityPhase4} from "./community-phase4-api";
import {handleSecurityCenter} from "./security-center-api";
import {restrictWrite,restrictPublication,flagSuspiciousInteraction} from "./security-access";
import {assessEvidencePair,analyzeEvidenceWithGemini} from "@/lib/community/evidence-engine";
import {NextRequest,NextResponse} from "next/server";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {invalidateCommunityCatalog,invalidatePublicHype,invalidatePublicProfile} from "@/lib/server/catalog-cache-invalidation";
import {z} from "zod";
import {resolveCatalogTheme} from "@/lib/catalog-themes";
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from "@/lib/supabase/config";
import {auditCapabilityWithAntivirus} from "@/lib/capabilities/antivirus";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey,readBoundedJson} from "@/lib/server/request-guard";
import {slugFromTitle,slugCandidate} from "@/lib/community/slug";
import {Kind,SubmissionInput,UpdateSubmissionInput,ReactionInput,CommentInput,ReviewInput,ProfileInput,RatingPoints,efficacyLabel,communityApproved} from "@/lib/community/schema";

const BUCKET="roforge-community-private";
type ApiVersion="v3"|"v3.5"|"v1";
type Db=SupabaseClient;
const ok=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const fail=(code:string,status=400)=>ok({error:code},status);
function dbAdmin():Db|null{
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 return key?createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
}
async function auth(req:NextRequest){
 const jwt=(req.headers.get("authorization")??"").match(/^Bearer ([-_A-Za-z0-9.]+)$/i)?.[1];
 if(!jwt)return null;
 const client=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{global:{headers:{Authorization:"Bearer "+jwt}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await client.auth.getUser(jwt);
 return error||!data.user?null:data.user;
}
function isAdmin(user:{app_metadata?:Record<string,unknown>}|null){return user?.app_metadata?.roforge_role==="admin";}
function isAsset(kind:string){return kind==="asset";}
function allowedKind(version:ApiVersion,kind:string){
 return version==="v3.5"?isAsset(kind):version==="v3"?!isAsset(kind):false;
}
function fingerprint(files:Array<{path:string;content:string;encoding?:string}>){
 const h=createHash("sha256");
 for(const file of [...files].sort((a,b)=>a.path.localeCompare(b.path))){
  h.update(file.path);h.update("\0");h.update(Buffer.from(file.content,file.encoding==="base64"?"base64":"utf8"));h.update("\0");
 }
 return h.digest("hex");
}
function validMedia(media:{mediaType:string;content:string}):boolean{
 const b=Buffer.from(media.content,"base64");
 if(b.length===0||b.length>1_500_000||b.toString("base64")!==media.content)return false;
 if(media.mediaType==="image/png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(media.mediaType==="image/jpeg")return b[0]===255&&b[1]===216&&b[b.length-2]===255&&b[b.length-1]===217;
 if(media.mediaType==="video/mp4")return b.length>12&&b.toString("ascii",4,8)==="ftyp";
 return false;
}
type Metric={submission_id:string;stars:number;hypes:number;review_count:number;efficacy:number;positive_reviews:number;negative_reviews:number;efficacy_label:string;community_approved:boolean};
async function metrics(db:Db,ids:string[]):Promise<Record<string,Metric>>{
 if(!ids.length)return {};
 const {data}=await db.from("community_metrics").select("submission_id,stars,hypes,review_count,efficacy,positive_reviews,negative_reviews").in("submission_id",ids);
 return Object.fromEntries((data??[]).map(m=>[m.submission_id,{submission_id:m.submission_id,stars:m.stars,hypes:m.hypes,review_count:m.review_count,efficacy:m.efficacy,positive_reviews:m.positive_reviews,negative_reviews:m.negative_reviews,efficacy_label:efficacyLabel(m.efficacy,m.review_count),community_approved:communityApproved(m.efficacy,m.review_count)}]));
}
async function publicEntries(db:Db,version:ApiVersion,sort:string,limit:number,query:string,kind?:string,discipline?:string|null,offset=0){
 let q=db.from("community_submissions").select("id,owner_id,kind,slug,title,description,version,category,catalog_theme,license,source_url,tags,status,audit_status,roforge_verified,published_at,created_at,support_status,availability",{count:discipline==="ui"?"exact":undefined}).eq("status","approved");
 q=version==="v3.5"?q.eq("kind","asset"):q.neq("kind","asset");
 if(kind)q=q.eq("kind",kind);
 if(discipline==="ui")q=q.or("category.ilike.ui,category.ilike.ux,category.ilike.ui/ux,category.ilike.%interface%,category.ilike.%hud%,tags.cs.{ui},tags.cs.{ux},tags.cs.{ui/ux},tags.cs.{hud},tags.cs.{interface}");
 if(query)q=q.ilike("title","%"+query.replace(/[%_]/g,"")+"%");
 const ordered=q.order("published_at",{ascending:false}).order("id",{ascending:false});
 const {data,error,count}=await (discipline==="ui"
  ? ordered.range(offset,offset+limit-1)
  : ordered.limit(500));
 if(error)throw error;
 const rows=data??[];
 const score=await metrics(db,rows.map(e=>e.id));
 const authors=await userNames(db,rows.map(e=>e.owner_id));
 const enriched=rows.map(e=>({...e,author:authors[e.owner_id]??null,metrics:score[e.id]??{stars:0,hypes:0,review_count:0,efficacy:0,positive_reviews:0,negative_reviews:0,efficacy_label:"Não avaliado",community_approved:false}}));
 enriched.sort((a,b)=>sort==="recent"?new Date(b.published_at??0).getTime()-new Date(a.published_at??0).getTime():sort==="efficacy"?(b.metrics.review_count>=5?b.metrics.efficacy:-1)-(a.metrics.review_count>=5?a.metrics.efficacy:-1)||b.metrics.hypes-a.metrics.hypes:b.metrics.hypes-a.metrics.hypes||b.metrics.stars-a.metrics.stars);
 return {results:enriched.slice(0,limit),total:discipline==="ui"?(count??enriched.length):enriched.length,limit,
  ...(discipline==="ui"?{next_offset:count!==null&&count!==undefined&&offset+limit<count?offset+limit:null}:{ranked_sample_limit:500})};
}
async function userNames(db:Db,ids:string[]):Promise<Record<string,{username:string;display_name:string}>>{
 const unique=[...new Set(ids)].filter(Boolean);
 if(!unique.length)return {};
 const {data}=await db.from("profiles").select("id,username,display_name").in("id",unique);
 return Object.fromEntries((data??[]).map(u=>[u.id,{username:u.username,display_name:u.display_name}]));
}
async function submission(db:Db,id:string){
 if(!z.string().uuid().safeParse(id).success)return null;
 const {data}=await db.from("community_submissions").select("*").eq("id",id).maybeSingle();
 return data;
}
async function body(req:NextRequest){
 const result=await readBoundedJson(req,6_000_000);
 return result.ok?{value:result.data}:{response:result.response};
}
function rate(req:NextRequest,limit=25){
 const result=checkRateLimit("community:"+getRateLimitKey(req),limit,60_000);
 return result.allowed?null:fail("RATE_LIMITED",429);
}
async function requireWrite(req:NextRequest){
 const user=await auth(req);
 const db=dbAdmin();
 return {user,db,error:!user?fail("AUTH_REQUIRED",401):!db?fail("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503):null};
}
async function uploadSubmission(req:NextRequest,version:ApiVersion){
 const guard=rate(req,6);if(guard)return guard;
 const {user,db,error}=await requireWrite(req);if(error||!user||!db)return error!;
 const result=await body(req);if("response" in result)return result.response!;
 const parsed=SubmissionInput.safeParse(result.value);
 if(!parsed.success)return fail("INVALID_SUBMISSION");
 const input=parsed.data;
 const catalog_theme=resolveCatalogTheme(input).id;
 const restriction=await restrictPublication(db,user.id);if(restriction)return restriction;
 if(input.endpoint_url){
  try{input.files=[endpointFile(input.endpoint_url)];}catch{return fail("INVALID_MCP_ENDPOINT");}
 }
 if(!allowedKind(version,input.kind))return fail("INVALID_NAMESPACE_KIND");
 let audit;
 try{audit=await auditPublication(input.kind,input.files);}
 catch{return fail("UNINSPECTABLE_PACKAGE",415);}
 const hash=fingerprint(input.files);
 const {data:duplicate,error:duplicateError}=await db.from("community_submissions")
  .select("id,status,audit_summary").eq("owner_id",user.id).eq("content_sha256",hash)
  .neq("status","removed").order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(duplicateError)return fail("DUPLICATE_LOOKUP_FAILED",503);
 // Permit the same original to be scanned again after the legacy unsupported-format block.
 // Keep the previous submission and security case for the audit trail.
 const previousFindings=duplicate?.audit_summary?.findings;
 const legacyRetry=duplicate?.status==="blocked"&&Array.isArray(previousFindings)&&previousFindings.length>0&&
  previousFindings.every((finding:{code?:string})=>finding.code==="BINARY_NOT_SCANNED")&&
  audit.status!=="blocked"&&audit.antivirus.status==="clean";
 if(duplicate&&!legacyRetry)return ok({error:"DUPLICATE_CONTENT",existing_id:duplicate.id},409);
 const baseSlug=slugFromTitle(input.title);
 const {data:occupiedSlugs,error:slugLookupError}=await db.from("community_submissions").select("slug").eq("kind",input.kind).like("slug",baseSlug+"%").limit(1000);
 if(slugLookupError)return fail("SLUG_LOOKUP_FAILED",503);
 const used=new Set((occupiedSlugs??[]).map(row=>row.slug));
 let candidateIndex=1;
 while(used.has(slugCandidate(baseSlug,candidateIndex))&&candidateIndex<=1000)candidateIndex++;
 if(candidateIndex>1000)return fail("SLUG_CAPACITY_EXCEEDED",409);
 const status=audit.status==="blocked"?"blocked":audit.antivirus.status==="clean"&&audit.status==="no-static-indicators"?"approved":"review";
 const id=crypto.randomUUID();
 const manifest=input.files.map(f=>({path:f.path,bytes:Buffer.byteLength(f.content,f.encoding==="base64"?"base64":"utf8"),sha256:createHash("sha256").update(Buffer.from(f.content,f.encoding==="base64"?"base64":"utf8")).digest("hex")}));
 const saved:string[]=[];
 // All uploads remain private until approved. Blocked files are retained for authorized review.
 {
  for(const f of input.files){
   const path=user.id+"/"+id+"/package/"+f.path;
   const upload=await db.storage.from(BUCKET).upload(path,Buffer.from(f.content,f.encoding==="base64"?"base64":"utf8"),{upsert:false,contentType:"application/octet-stream"});
   if(upload.error){if(saved.length)await db.storage.from(BUCKET).remove(saved);return fail("UPLOAD_FAILED",503);}
   saved.push(path);
  }
 }
 let slug="";
 let dbError:{code?:string}|null=null;
 for(let attempt=0;attempt<12;attempt++){
  slug=slugCandidate(baseSlug,candidateIndex++);
  const write=await db.from("community_submissions").insert({
   id,owner_id:user.id,...Object.fromEntries(["kind","title","description","version","category","license","source_url","tags","support_status","availability"].map(k=>[k,input[k as keyof typeof input]??null])),
   slug,catalog_theme,content_sha256:hash,file_manifest:manifest,status,audit_status:audit.status,
   audit_summary:{findings:audit.findings,antivirus:audit.antivirus,disclaimer:audit.disclaimer,format:audit.format},
   published_at:status==="approved"?new Date().toISOString():null
  });
  dbError=write.error;
  if(!dbError)break;
  if(dbError.code!=="23505")break;
  // Concurrent requests are arbitrated by the database's UNIQUE(kind,slug).
  // Retry only if this specific slug was claimed, not on unrelated constraints.
  const check=await db.from("community_submissions").select("id").eq("kind",input.kind).eq("slug",slug).maybeSingle();
  if(check.error||!check.data)break;
 }
 if(dbError){if(saved.length)await db.storage.from(BUCKET).remove(saved);return fail(dbError.code==="23505"?"DUPLICATE_SUBMISSION":"SUBMISSION_SAVE_FAILED",dbError.code==="23505"?409:503);}
 const disposition=reviewDisposition(audit.findings);
 if(status==="blocked"||disposition.hold){
  const {error:caseError}=await db.rpc("security_record_submission_review",{p_submission:id,p_user:user.id,
   p_reason:!audit.format.ok?"Cabeçalho de publicação não suportado.":disposition.lock?"Assinatura de malware detectada; revisão necessária.":"Indicadores de segurança exigem revisão.",
   p_hold:disposition.hold,p_lock:disposition.lock});
  if(caseError)return fail("SECURITY_REVIEW_RECORD_FAILED",503);
 }
 if(status==="approved")invalidateCommunityCatalog({kind:input.kind,id,themes:[catalog_theme]});
 return ok({id,slug,status,catalog_theme,audit_status:audit.status,format:audit.format,antivirus:audit.antivirus,findings:audit.findings,public:status==="approved"},201);
}
async function reviewSubmit(req:NextRequest,version:ApiVersion){
 const guard=rate(req,5);if(guard)return guard;
 const {user,db,error}=await requireWrite(req);if(error||!user||!db)return error!;
 const result=await body(req);if("response" in result)return result.response!;
 const parsed=ReviewInput.safeParse(result.value);if(!parsed.success)return fail("INVALID_REVIEW");
 const input=parsed.data;
 const entry=await submission(db,input.submission_id);
 if(!entry||entry.status!=="approved"||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
 if(entry.availability!=="available")return fail("NOT_RELEASED",423);
 if(entry.owner_id===user.id)return fail("SELF_REVIEW_FORBIDDEN",403);
 const risk=await flagSuspiciousInteraction(db,req,user,entry.id,"review");
 if(risk.suspicious)return fail("COORDINATED_ACTIVITY_REVIEW_REQUIRED",409);
 const {data:existing}=await db.from("community_reviews").select("id").eq("submission_id",entry.id).eq("user_id",user.id).eq("version",entry.version).maybeSingle();
 if(existing)return fail("REVIEW_ALREADY_EXISTS",409);
 const media=[input.before,input.after];
 const suffixes=["before","after"] as const;
 for(let i=0;i<media.length;i++){
  if(!validMedia(media[i]))return fail("EVIDENCE_SIGNATURE_INVALID",415);
  const ext=media[i].mediaType==="image/png"?"png":media[i].mediaType==="image/jpeg"?"jpg":"mp4";
  const audit=await auditCapabilityWithAntivirus([{path:suffixes[i]+"."+ext,encoding:"base64",content:media[i].content,mediaType:media[i].mediaType}]);
  if(audit.antivirus.status!=="clean")return fail("EVIDENCE_ANTIVIRUS_NOT_CLEAN",422);
 }
 const evidenceAssessment=assessEvidencePair(input.before,input.after);
 if(evidenceAssessment.decision==="insufficient_evidence")return fail("EVIDENCE_IDENTICAL_BEFORE_AFTER",422);
 const geminiTriage=await analyzeEvidenceWithGemini(input.before,input.after,{title:entry.title,task:input.task_description});
 const id=crypto.randomUUID();
 const paths=media.map((m,i)=>user.id+"/"+id+"/evidence/"+suffixes[i]+(m.mediaType==="image/png"?".png":m.mediaType==="image/jpeg"?".jpg":".mp4"));
 const saved:string[]=[];
 for(let i=0;i<media.length;i++){
  const out=await db.storage.from(BUCKET).upload(paths[i],Buffer.from(media[i].content,"base64"),{upsert:false,contentType:media[i].mediaType});
  if(out.error){if(saved.length)await db.storage.from(BUCKET).remove(saved);return fail("EVIDENCE_UPLOAD_FAILED",503);}
  saved.push(paths[i]);
 }
 const {error:dbError}=await db.from("community_reviews").insert({
  id,submission_id:entry.id,user_id:user.id,rating:input.rating,score:RatingPoints[input.rating],
  task_description:input.task_description,commentary:input.commentary,before_path:paths[0],after_path:paths[1],gemini_triage:geminiTriage,
  version:entry.version,status:"pending"
 });
 if(dbError){await db.storage.from(BUCKET).remove(saved);return fail("REVIEW_SAVE_FAILED",503);}
 return ok({id,status:"pending",evidence_precheck:evidenceAssessment,gemini_triage:geminiTriage,message:"Evidências triadas; Gemini é consultivo e não comprova uso real da Skill. A publicação da avaliação exige revisão humana."},201);
}
async function moderation(req:NextRequest){
 const {user,db,error}=await requireWrite(req);if(error||!user||!db)return error!;
 if(!isAdmin(user))return fail("FORBIDDEN",403);
 const result=await body(req);if("response" in result)return result.response!;
 const parsed=z.object({entity:z.enum(["submission","review","version"]),id:z.string().uuid(),decision:z.enum(["approve","reject"])}).strict().safeParse(result.value);
 if(!parsed.success)return fail("INVALID_MODERATION");
 const {entity,id,decision}=parsed.data;
 if(entity==="submission"){
  const row=await submission(db,id);if(!row)return fail("NOT_FOUND",404);
  if(decision==="approve"&&!canApproveAudit(row.audit_status,row.audit_summary))
   return ok({error:"AUDIT_NOT_CLEAN",message:"A aprovação exige triagem estática desbloqueada e antivírus concluído.",
    audit_status:row.audit_status,antivirus_status:row.audit_summary?.antivirus?.status??"unknown",
    next_action:"Corrija os achados e envie novamente o pacote."},422);
  const {error:err}=await db.from("community_submissions").update({status:decision==="approve"?"approved":"blocked",roforge_verified:decision==="approve",published_at:decision==="approve"?new Date().toISOString():null}).eq("id",id);
  if(err)return fail("MODERATION_FAILED",503);
  invalidateCommunityCatalog({kind:row.kind,id,themes:[row.catalog_theme??null]});
 }else if(entity==="review"){
  const {error:err}=await db.from("community_reviews").update({status:decision==="approve"?"verified":"rejected"}).eq("id",id);
  if(err)return fail("MODERATION_FAILED",503);
 }else{
  const {data:version}=await db.from("community_versions").select("id,status,submission_id").eq("id",id).maybeSingle();
  if(!version||version.status!=="review")return fail("VERSION_NOT_PENDING",409);
  if(decision==="approve"){
   const {error:err}=await db.rpc("community_activate_version",{p_version_id:id});
   if(err)return fail("VERSION_AUDIT_NOT_CLEAN",422);
   const {data:parent}=await db.from("community_submissions").select("kind,catalog_theme").eq("id",version.submission_id).maybeSingle();
   if(parent)invalidateCommunityCatalog({kind:parent.kind,id:version.submission_id,themes:[parent.catalog_theme??null]});
   else invalidateCommunityCatalog();
  }else{
   const {error:err}=await db.from("community_versions").update({status:"blocked"}).eq("id",id);
   if(err)return fail("MODERATION_FAILED",503);
  }
 }
 return ok({id,decision});
}
async function fileLink(db:Db,entry:Record<string,unknown>,path:string){
 if(entry.status!=="approved")return fail("NOT_FOUND",404);
 if(entry.availability!=="available")return fail("NOT_RELEASED",423);
 const found=(entry.file_manifest as Array<{path:string}>).some(f=>f.path===path);
 if(!found)return fail("NOT_FOUND",404);
 const storagePath=(entry.storage_owner_id??entry.owner_id)+"/"+entry.id+"/"+(entry.current_storage_prefix??"package")+"/"+path;
 const {data,error}=await db.storage.from(BUCKET).createSignedUrl(storagePath,60,{download:path.split("/").pop()||"package"});
 return error||!data?fail("FILE_UNAVAILABLE",503):ok({url:data.signedUrl,expires_in:60});
}
export function communityAreaAllowed(version:ApiVersion,area:string):boolean{
 return version!=="v1"||["profiles","follows","notifications","collections","collection-items","collection-follows","privacy","security"].includes(area);
}
export async function handleCommunity(req:NextRequest,version:ApiVersion,path:string[]):Promise<NextResponse>{
 const [area,id,detail]=path;
 if(!communityAreaAllowed(version,area))return fail("NOT_FOUND",404);
 const sec=await handleSecurityCenter(req,version,path);
 if(sec)return sec;
 let cachedActor:ReturnType<typeof auth>|undefined;
 const requestActor=()=>cachedActor??=auth(req);
 if(req.method!=="GET"){
  const user=await requestActor();const admin=dbAdmin();
  if(user&&admin){
   const restriction=await restrictWrite(admin,user.id);if(restriction)return restriction;
   const {data:preferences,error:preferencesError}=await admin.from("user_privacy_choices").select("terms_version").eq("user_id",user.id).maybeSingle();
   if(preferencesError)return fail("TERMS_VALIDATION_UNAVAILABLE",503);
   if(preferences?.terms_version!=="2026-12-13")return fail("TERMS_ACCEPTANCE_REQUIRED",428);
  }
 }
 const phase4=await handleCommunityPhase4(req,version,path);
 if(phase4)return phase4;
 const db=dbAdmin();
 if(!db)return fail("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 const method=req.method;
 if(["threads","thread","thread-replies","request-votes","follows","notifications","watches","versions","support"].includes(area))return handleCommunitySocial(req,version,path) as Promise<NextResponse>;
 try{
  if(area==="catalog-hype"){
   if(version!=="v3"||id||detail)return fail("NOT_FOUND",404);
   const limited=rate(req,60);if(limited)return limited;
   return await handleCatalogHype(req,db,requestActor);
  }
  if(method==="GET"){
   const actor=await auth(req);
   if(area==="submissions"&&!id||area==="rankings"){
    const params=req.nextUrl.searchParams;
    const sort=area==="rankings"?"hype":params.get("sort")??"hype";
    const limit=Math.min(100,Math.max(1,Number(params.get("limit")||20)||20));
    const kind=params.get("kind");
    if(kind&&!Kind.safeParse(kind).success)return fail("INVALID_KIND",400);
    return ok(await publicEntries(db,version,sort,limit,(params.get("q")??"").slice(0,80),kind??undefined,params.get("discipline"),Math.min(100000,Math.max(0,Math.floor(Number(params.get("offset")||0)||0)))));
   }
   if(area==="mine"){
    if(!actor)return fail("AUTH_REQUIRED",401);
    const {data,error}=await db.from("community_submissions").select("id,kind,title,slug,status,audit_status,availability,created_at").eq("owner_id",actor.id).order("created_at",{ascending:false}).limit(100);
    return error?fail("DATABASE_ERROR",503):ok({results:(data??[]).filter(e=>allowedKind(version,e.kind))});
   }
   if(area==="submissions"&&id){
    const entry=await submission(db,id);
    if(!entry||!allowedKind(version,entry.kind)||entry.status!=="approved"&&entry.owner_id!==actor?.id&&!isAdmin(actor))return fail("NOT_FOUND",404);
    if(detail==="audit"){
     if(entry.owner_id!==actor?.id&&!isAdmin(actor))return fail("FORBIDDEN",403);
     return ok({id:entry.id,status:entry.status,audit:entry.audit_summary});
    }
    if(detail==="files"){
     const filename=req.nextUrl.searchParams.get("path")??"";
     return fileLink(db,entry,filename);
    }
    const {data:author}=await db.from("profiles").select("username,display_name,avatar_url").eq("id",entry.owner_id).maybeSingle();
    const score=await metrics(db,[entry.id]);
    const {audit_summary:privateAudit,storage_owner_id:_storageOwner,...publicEntry}=entry;
    void _storageOwner;
    return ok({entry:{...publicEntry,author,metrics:score[entry.id]??null,audit_summary:entry.owner_id===actor?.id?privateAudit:{antivirus:privateAudit?.antivirus}}});
   }
   if(area==="comments"&&id){
    const entry=await submission(db,id);if(!entry||entry.status!=="approved"||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
    const {data}=await db.from("community_comments").select("id,user_id,body,sentiment,created_at").eq("submission_id",id).order("created_at",{ascending:false}).limit(100);
    const names=await userNames(db,(data??[]).map(c=>c.user_id));
    return ok({results:(data??[]).map(c=>({...c,author:names[c.user_id]??null}))});
   }
   if(area==="reviews"&&id){
    const entry=await submission(db,id);if(!entry||entry.status!=="approved"||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
    const {data}=await db.from("community_reviews").select("id,user_id,rating,score,task_description,commentary,status,version,created_at").eq("submission_id",id).eq("status","verified").order("created_at",{ascending:false}).limit(100);
    const names=await userNames(db,(data??[]).map(r=>r.user_id));
    return ok({results:(data??[]).map(r=>({...r,author:names[r.user_id]??null}))});
   }
   if(area==="review-evidence"&&id){
    const {data:review}=await db.from("community_reviews").select("id,user_id,status,submission_id,before_path,after_path").eq("id",id).maybeSingle();
    if(!review)return fail("NOT_FOUND",404);
    const entry=await submission(db,review.submission_id);
    if(!entry||!allowedKind(version,entry.kind)||entry.status!=="approved")return fail("NOT_FOUND",404);
    if(review.status!=="verified"&&review.user_id!==actor?.id&&!isAdmin(actor))return fail("NOT_FOUND",404);
    const stage=req.nextUrl.searchParams.get("stage");
    if(stage!=="before"&&stage!=="after")return fail("INVALID_STAGE");
    const {data,error}=await db.storage.from(BUCKET).createSignedUrl(stage==="before"?review.before_path:review.after_path,60);
    return error||!data?fail("EVIDENCE_UNAVAILABLE",503):ok({url:data.signedUrl,expires_in:60});
   }
   if(area==="profiles"&&id&&id!=="me"){
    const {data}=await db.from("profiles").select("id,username,display_name,avatar_url,banner_url,bio,links,created_at").eq("username",id).maybeSingle();
    if(!data)return fail("PROFILE_NOT_FOUND",404);
    const {data:entries}=await db.from("community_submissions").select("id,kind,slug,title,description,status,created_at").eq("owner_id",data.id).eq("status","approved").order("created_at",{ascending:false}).limit(100);
    const ids=(entries??[]).map(e=>e.id);
    return ok({profile:data,publications:(entries??[]).map(e=>({...e,metrics:null})),metrics:await metrics(db,ids)});
   }
   if(area==="profiles"&&id==="me"){
    if(!actor)return fail("AUTH_REQUIRED",401);
    const {data}=await db.from("profiles").select("id,username,display_name,avatar_url,banner_url,bio,links").eq("id",actor.id).maybeSingle();
    return ok({profile:data});
   }
   return fail("NOT_FOUND",404);
  }
  if(!["POST","PUT","PATCH","DELETE"].includes(method))return fail("METHOD_NOT_ALLOWED",405);
  if(area==="evidence-precheck"&&method==="POST"&&!id&&version!=="v1"){
   const denied=rate(req,10);if(denied)return denied;
   const {user,error}=await requireWrite(req);if(error||!user)return error!;
   const input=await body(req);if("response" in input)return input.response!;
   const mediaSchema=z.object({mediaType:z.enum(["image/png","image/jpeg","video/mp4"]),content:z.string().min(1).max(2_000_000)}).strict();
   const parsed=z.object({before:mediaSchema,after:mediaSchema}).strict().safeParse(input.value);
   if(!parsed.success)return fail("INVALID_EVIDENCE");
   if(!validMedia(parsed.data.before)||!validMedia(parsed.data.after))return fail("EVIDENCE_SIGNATURE_INVALID",415);
   const assessment=assessEvidencePair(parsed.data.before,parsed.data.after);
   return ok({...assessment,antivirus:"not_performed",gemini_triage:{status:"skipped",signals:["NOT_SENT_TO_GEMINI_IN_PRECHECK"],human_review_required:true},status:assessment.decision==="manual_review"?"prechecked":"rejected"},assessment.decision==="manual_review"?200:422);
  }
  if(area==="submissions"&&method==="POST"&&!id&&version!=="v1")return uploadSubmission(req,version);
  if(area==="reviews"&&method==="POST"&&!id&&version!=="v1")return reviewSubmit(req,version);
  const guard=rate(req);if(guard)return guard;
  const {user,error}=await requireWrite(req);if(error||!user)return error!;
  if(area==="profiles"&&id==="me"&&method==="PATCH"){
   const result=await body(req);if("response" in result)return result.response!;
   const parsed=ProfileInput.safeParse(result.value);if(!parsed.success)return fail("INVALID_PROFILE");
   const {error:err}=await db.from("profiles").update(parsed.data).eq("id",user.id);
   if(err)return fail(err.code==="23505"?"USERNAME_TAKEN":"PROFILE_UPDATE_FAILED",err.code==="23505"?409:503);
   const {data:updatedProfile}=await db.from("profiles").select("username").eq("id",user.id).maybeSingle();
   if(updatedProfile?.username)invalidatePublicProfile(updatedProfile.username);
   return ok({updated:true});
  }
  if(area==="moderation"&&method==="POST")return moderation(req);
  if(version==="v1")return fail("NOT_FOUND",404);
  if(area==="submissions"&&id&&["PATCH","DELETE"].includes(method)){
   const entry=await submission(db,id);
   if(!entry||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
   if(entry.owner_id!==user.id)return fail("FORBIDDEN",403);
   if(method==="DELETE"){
    const {data:versions}=await db.from("community_versions").select("file_manifest,storage_prefix").eq("submission_id",id);
    const paths=(versions??[]).flatMap(v=>(v.file_manifest as Array<{path:string}>).map(f=>user.id+"/"+id+"/"+v.storage_prefix+"/"+f.path));
    if(paths.length)await db.storage.from(BUCKET).remove(paths);
    const {error:err}=await db.from("community_submissions").delete().eq("id",id).eq("owner_id",user.id);
    if(err)return fail("DELETE_FAILED",503);
    if(entry.status==="approved")invalidateCommunityCatalog({kind:entry.kind,id,themes:[entry.catalog_theme??null]});
    return ok({deleted:true});
   }
   const result=await body(req);if("response" in result)return result.response!;
   const parsed=UpdateSubmissionInput.safeParse(result.value);if(!parsed.success)return fail("INVALID_UPDATE");
   // Metadata-only corrections retain the original binary SHA and scan result.
   // Revisions with different files must be resubmitted and scanned as a new version.
   if(parsed.data.availability==="available"&&entry.availability!=="available"&&(entry.status!=="approved"||entry.audit_status!=="no-static-indicators"||entry.audit_summary?.antivirus?.status!=="clean"))return fail("RELEASE_AUDIT_REQUIRED",422);
   if(entry.availability==="available"&&parsed.data.availability&&parsed.data.availability!=="available")return fail("ALREADY_RELEASED",409);
   const metadataChanged=[parsed.data.title,parsed.data.description,parsed.data.category,parsed.data.tags].some(value=>value!==undefined);
   const catalog_theme=metadataChanged?resolveCatalogTheme({kind:entry.kind,title:parsed.data.title??entry.title,description:parsed.data.description??entry.description,category:parsed.data.category??entry.category,tags:parsed.data.tags??entry.tags}).id:entry.catalog_theme;
   const {error:err}=await db.from("community_submissions").update({...parsed.data,...(metadataChanged?{catalog_theme}:{}),roforge_verified:parsed.data.availability===undefined?false:entry.roforge_verified}).eq("id",id).eq("owner_id",user.id);
   if(err)return fail("UPDATE_FAILED",503);
   const previewChanged=metadataChanged||parsed.data.availability!==undefined||parsed.data.source_url!==undefined;
   if(entry.status==="approved"&&previewChanged)invalidateCommunityCatalog({kind:entry.kind,id,themes:[entry.catalog_theme??null,catalog_theme??null]});
   return ok({updated:true,status:entry.status,catalog_theme});
  }
  if(area==="reactions"&&(method==="PUT"||method==="DELETE")){
   const result=await body(req);if("response" in result)return result.response!;
   const parsed=ReactionInput.safeParse(result.value);if(!parsed.success)return fail("INVALID_REACTION");
   const entry=await submission(db,parsed.data.submission_id);
   if(!entry||entry.status!=="approved"||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
   if(entry.availability!=="available")return fail("NOT_RELEASED",423);
   if(entry.owner_id===user.id)return fail("SELF_REACTION_FORBIDDEN",403);
   const response=async(active:boolean)=>{
    if(parsed.data.kind!=="hype")return ok({active});
    invalidatePublicHype(entry.kind);
    const count=await readResourceHypeCount(db,"community:"+entry.id);
    return ok(count===null?{active}:{active,hypes:count});
   };
   if(method==="PUT"){
    const risk=await flagSuspiciousInteraction(db,req,user,entry.id,parsed.data.kind==="star"?"star":"hype");
    if(risk.suspicious)return fail("COORDINATED_ACTIVITY_REVIEW_REQUIRED",409);
    const {error:err}=await db.from("community_reactions").upsert({...parsed.data,user_id:user.id},{onConflict:"submission_id,user_id,kind",ignoreDuplicates:true});
    return err?fail("REACTION_FAILED",503):await response(true);
   }
   const {error:err}=await db.from("community_reactions").delete().eq("submission_id",entry.id).eq("user_id",user.id).eq("kind",parsed.data.kind);
   return err?fail("REACTION_FAILED",503):await response(false);
  }
  if(area==="comments"&&method==="POST"&&!id){
   const result=await body(req);if("response" in result)return result.response!;
   const parsed=CommentInput.safeParse(result.value);if(!parsed.success)return fail("INVALID_COMMENT");
   const entry=await submission(db,parsed.data.submission_id);
   if(!entry||entry.status!=="approved"||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
   if(entry.availability!=="available")return fail("NOT_RELEASED",423);
   const {data,error:err}=await db.from("community_comments").insert({...parsed.data,user_id:user.id}).select("id").single();
   return err?fail("COMMENT_FAILED",503):ok({id:data.id},201);
  }
  if(area==="comments"&&id&&method==="DELETE"){
   const {data:comment}=await db.from("community_comments").select("id,submission_id,user_id").eq("id",id).maybeSingle();
   if(!comment||comment.user_id!==user.id)return fail("NOT_FOUND",404);
   const parent=await submission(db,comment.submission_id);
   if(!parent||!allowedKind(version,parent.kind))return fail("NOT_FOUND",404);
   const {error:err}=await db.from("community_comments").delete().eq("id",id).eq("user_id",user.id);
   return err?fail("COMMENT_DELETE_FAILED",503):ok({deleted:true});
  }
  if(area==="reports"&&method==="POST"){
   const result=await body(req);if("response" in result)return result.response!;
   const parsed=z.object({submission_id:z.string().uuid(),reason:z.string().trim().min(10).max(2000)}).strict().safeParse(result.value);
   if(!parsed.success)return fail("INVALID_REPORT");
   const entry=await submission(db,parsed.data.submission_id);
   if(!entry||entry.status!=="approved"||!allowedKind(version,entry.kind))return fail("NOT_FOUND",404);
   const {error:err}=await db.from("community_reports").upsert({...parsed.data,user_id:user.id},{onConflict:"submission_id,user_id"});
   if(err)return fail("REPORT_FAILED",503);
   const {data:after}=await db.from("community_submissions").select("status").eq("id",entry.id).maybeSingle();
   if(after?.status!=="approved")invalidateCommunityCatalog({kind:entry.kind,id:entry.id,themes:[entry.catalog_theme??null]});
   return ok({reported:true,notice:"Denúncias de boa-fé não são punidas por resultado inconclusivo. Denúncias deliberadamente fraudulentas podem ser sancionadas."});
  }
  return fail("NOT_FOUND",404);
 }catch(err){
  console.error("Community API request failed",err instanceof Error?err.message:"Unknown server error");
  return fail("COMMUNITY_SERVER_ERROR",503);
 }
}
