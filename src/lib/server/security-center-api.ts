import {invalidateCommunityCatalog} from "./catalog-cache-invalidation";
import {canApproveAudit} from "@/lib/capabilities/audit-approval";
import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {isUsageKey} from "@/lib/community/usage-key";
import {ResourceKey,resolveResource} from "@/lib/community/resource-keys";
import {adminClient,actorFrom,answer,denied,guard,isAdmin,jsonInput,uuid,type DB,type Namespace} from "@/lib/server/community-phase4-core";
import {accountState,restrictWrite} from "./security-access";
import {canActOnAccount,staffRole,roleRank} from "./team-roles";
import {handlePrivacy} from "./security-privacy-api";

async function reputation(db:DB,userId:string){
 const [submissions,reviews,penalties,flags]=await Promise.all([
  db.from("community_submissions").select("id,status,support_status").eq("owner_id",userId).limit(500),
  db.from("community_reviews").select("id,status").eq("user_id",userId).limit(500),
  db.from("security_penalties").select("id,kind,status").eq("user_id",userId).limit(100),
  db.from("security_behavior_events").select("id,suspicious").eq("actor_id",userId).eq("suspicious",true).limit(100)
 ]);
 if(submissions.error||reviews.error||penalties.error||flags.error)return null;
 const approved=(submissions.data??[]).filter(e=>e.status==="approved").length;
 const rejected=(submissions.data??[]).filter(e=>e.status==="blocked").length;
 const verified=(reviews.data??[]).filter(e=>e.status==="verified").length;
 const confirmed=(penalties.data??[]).filter(e=>e.status!=="revoked").length;
 const suspicious=(flags.data??[]).length;
 const scored=approved>0||verified>0||confirmed>0;
 const security=Math.max(0,100-confirmed*25-rejected*4);
 const quality=Math.min(100,50+approved*5+verified*2);
 const maintenance=Math.min(100,40+(submissions.data??[]).filter(x=>x.support_status==="active").length*12);
 const integrity=Math.max(0,100-confirmed*12-Math.min(suspicious,10)*2);
 const contributions=Math.min(100,40+approved*5+verified*3);
 const score=scored?Math.max(0,Math.min(100,Math.round(security*.3+quality*.25+maintenance*.15+integrity*.2+contributions*.1))):null;
 return {user_id:userId,score,classification:score===null?"nao_classificado":score>=85?"confiavel":score>=65?"regular":score>=40?"em_observacao":"restrito",
  factors:score===null?{}:{security,quality,maintenance,integrity,contributions},approved_publications:approved,verified_reviews:verified,confirmed_penalties:confirmed,
  note:"Índice indicativo, não atesta ausência de vulnerabilidades, autoria verdadeira ou confiança absoluta."};
}
async function usage(req:NextRequest,db:DB,id?:string){
 if(req.method==="GET"&&id){
  if(!ResourceKey.safeParse(id).success)return denied("INVALID_RESOURCE_KEY");
  if(!await resolveResource(db,id))return denied("NOT_FOUND",404);
  const cutoff=new Date(Date.now()-120_000).toISOString();
  const [active,total]=await Promise.all([
   db.from("security_usage_sessions").select("user_id,kind").eq("resource_key",id).gte("last_seen",cutoff).limit(2000),
   db.from("security_usage_totals").select("unique_users").eq("resource_key",id).maybeSingle()
  ]);
  if(active.error||total.error)return denied("USAGE_UNAVAILABLE",503);
  const unique=new Set((active.data??[]).map(s=>s.user_id)).size;
  let downloads:{today:number;total:number}|undefined;
  if(id.startsWith("catalog:asset:")){
   const result=await db.rpc("catalog_asset_download_counts",{p_slug:id.slice("catalog:asset:".length)});
   const row=Array.isArray(result.data)?result.data[0]:undefined;
   if(!result.error&&row)downloads={today:Number(row.today),total:Number(row.total)};
  }
  return answer({resource_key:id,active:unique,total:Number(total.data?.unique_users??0),downloads,
   estimated:false,coverage:"Apenas utilização registrada em sessões autenticadas no Roforge. Não inclui uso offline ou não instrumentado.",
   active_window_seconds:120});
 }
 if(req.method!=="POST"||id!=="heartbeat")return denied("METHOD_NOT_ALLOWED",405);
 const actor=await actorFrom(req);if(!actor)return denied("AUTH_REQUIRED",401);
 const restricted=await restrictWrite(db,actor.id);if(restricted)return restricted;
 const input=await jsonInput(req);if("error" in input)return input.error!;
 const parsed=z.object({resource_key:ResourceKey}).strict().safeParse(input.value);
 if(!parsed.success)return denied("INVALID_USAGE");
 if(!await resolveResource(db,parsed.data.resource_key))return denied("NOT_FOUND",404);
 const kind=actor.app_metadata?.client_type==="llm"?"llm":"human";
 const {error:e}=await db.from("security_usage_sessions").upsert({
  resource_key:parsed.data.resource_key,user_id:actor.id,kind,last_seen:new Date().toISOString()
 },{onConflict:"resource_key,user_id,kind"});
 if(e)return denied("USAGE_UPDATE_FAILED",503);
 const {error:uniqueError}=await db.from("security_usage_unique").upsert({
  resource_key:parsed.data.resource_key,user_id:actor.id
 },{onConflict:"resource_key,user_id",ignoreDuplicates:true});
 return uniqueError?denied("USAGE_UPDATE_FAILED",503):answer({recorded:true,kind});
}
export async function handleSecurityCenter(req:NextRequest,ns:Namespace,path:string[]):Promise<NextResponse|null>{
 const [area,id,action]=path;
 if(!["security","privacy","usage"].includes(area))return null;
 // Reject malformed usage paths before authentication, database access or rate-limit storage.
 if(area==="usage"&&(path.length!==2||!(req.method==="POST"&&id==="heartbeat")&&!(req.method==="GET"&&isUsageKey(id))))return denied("INVALID_USAGE_PATH",400);
 const limit=guard(req);if(limit)return limit;
 const db=adminClient();if(!db)return denied("COMMUNITY_SERVER_KEY_NOT_CONFIGURED",503);
 if(area==="privacy")return handlePrivacy(req,db,path.slice(1));
 try{
  if(area==="usage")return usage(req,db,id);
  const actor=await actorFrom(req);
  if(req.method==="GET"){
   if(id==="me"){
    if(!actor)return denied("AUTH_REQUIRED",401);
    const [state,penalties,appeals]=await Promise.all([
     accountState(db,actor.id),
     db.from("security_penalties").select("id,kind,warning_number,status,reason,starts_at,ends_at,created_at").eq("user_id",actor.id).order("created_at",{ascending:false}).limit(30),
     db.from("security_appeals").select("id,case_id,penalty_id,explanation,status,response,created_at,reviewed_at").eq("author_id",actor.id).order("created_at",{ascending:false}).limit(30)
    ]);
    return answer({state,penalties:penalties.data??[],appeals:appeals.data??[]});
   }
   if(id==="reputation"&&action&&uuid.test(action)){
    const {data:user}=await db.from("profiles").select("id").eq("id",action).maybeSingle();
    if(!user)return denied("NOT_FOUND",404);
    const score=await reputation(db,action);
    return score?answer(score):denied("REPUTATION_UNAVAILABLE",503);
   }
   if(id==="cases"){
    if(actor&&await restrictWrite(db,actor.id))return denied("FORBIDDEN",403);
    if(!isAdmin(actor))return denied("FORBIDDEN",403);
    const {data,error}=await db.from("security_cases").select("id,submission_id,accused_id,reason,status,created_at,resolved_at,previous_status,resolution_notes").order("created_at",{ascending:false}).limit(100);
    return error?denied("CASES_UNAVAILABLE",503):answer({results:data??[]});
   }
   if(id==="appeals"){
    if(actor&&await restrictWrite(db,actor.id))return denied("FORBIDDEN",403);
    if(!isAdmin(actor))return denied("FORBIDDEN",403);
    const {data,error}=await db.from("security_appeals").select("*").order("created_at",{ascending:false}).limit(100);
    return error?denied("APPEALS_UNAVAILABLE",503):answer({results:data??[]});
   }
   if(id==="audit"&&action&&uuid.test(action)){
    const {data}=await db.from("community_submissions").select("id,status,audit_status,roforge_verified").eq("id",action).maybeSingle();
    return data?answer({audit:data,notice:"Auditoria não equivale a garantia de segurança; use em ambiente isolado."}):denied("NOT_FOUND",404);
   }
   return denied("NOT_FOUND",404);
  }
  if(!actor)return denied("AUTH_REQUIRED",401);
  if(req.method==="POST"&&id==="appeals"&&!action){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({case_id:z.string().uuid().optional(),penalty_id:z.string().uuid().optional(),
    explanation:z.string().trim().min(15).max(4000)}).strict().refine(x=>!!x.case_id!==!!x.penalty_id).safeParse(input.value);
   if(!parsed.success)return denied("INVALID_APPEAL");
   if(parsed.data.penalty_id){
    const {data}=await db.from("security_penalties").select("id").eq("id",parsed.data.penalty_id).eq("user_id",actor.id).maybeSingle();
    if(!data)return denied("NOT_FOUND",404);
   }else{
    const {data}=await db.from("security_cases").select("id").eq("id",parsed.data.case_id!).eq("accused_id",actor.id).maybeSingle();
    if(!data)return denied("NOT_FOUND",404);
   }
   const {count}=await db.from("security_appeals").select("id",{count:"exact",head:true}).eq("author_id",actor.id).eq("status","pending");
   if((count??0)>=3)return denied("APPEAL_PENDING_LIMIT",409);
   const {data,error}=await db.from("security_appeals").insert({author_id:actor.id,...parsed.data}).select("id,status").single();
   return error?denied("APPEAL_FAILED",503):answer({appeal:data},201);
  }
  if(!isAdmin(actor))return denied("FORBIDDEN",403);
  if(await restrictWrite(db,actor.id))return denied("FORBIDDEN",403);
  const activeRole=await staffRole(db,actor.id);
  if(!activeRole||roleRank(activeRole)<3)return denied("FORBIDDEN",403);
  if(id==="cases"&&action&&uuid.test(action)&&req.method==="PATCH"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({decision:z.enum(["approved","malicious","dismissed"]),notes:z.string().trim().min(8).max(3000)}).strict().safeParse(input.value);
   if(!parsed.success)return denied("INVALID_DECISION");
   const {data:found}=await db.from("security_cases").select("*").eq("id",action).maybeSingle();
   if(!found||found.status!=="pending")return denied("CASE_NOT_PENDING",409);
   if(found.accused_id&&!await canActOnAccount(db,actor.id,activeRole,found.accused_id))return denied("FORBIDDEN",403);
   const {decision,notes}=parsed.data;
   if(found.submission_id){
    const {data:entry}=await db.from("community_submissions").select("kind,catalog_theme,status,audit_status,audit_summary").eq("id",found.submission_id).maybeSingle();
    if(decision==="approved"&&!canApproveAudit(entry?.audit_status,entry?.audit_summary))return denied("AUDIT_NOT_CLEAN",422);
    // Close with a clear public state: approved only after clean audit; otherwise removed from catalog.
    const status=decision==="approved"?"approved":"blocked";
    const {error}=await db.from("community_submissions").update({status,published_at:status==="approved"?new Date().toISOString():null}).eq("id",found.submission_id);
    if(error)return denied("RESOURCE_UPDATE_FAILED",503);
    if(entry)invalidateCommunityCatalog({kind:entry.kind,id:found.submission_id,themes:[entry.catalog_theme??null]});
    else invalidateCommunityCatalog();
   }
   if(decision==="malicious"&&found.accused_id){
    const {error}=await db.rpc("security_confirm_malicious",{p_user:found.accused_id,p_case:found.id,p_reason:notes});
    if(error)return denied("PENALTY_FAILED",503);
   }
   const {error}=await db.from("security_cases").update({status:decision,resolution_notes:notes,resolved_by:actor.id,resolved_at:new Date().toISOString()}).eq("id",found.id);
   if(error)return denied("CASE_RESOLUTION_FAILED",503);
   if(found.accused_id){
    const {data:pending}=await db.from("security_cases").select("id").eq("accused_id",found.accused_id).eq("status","pending").limit(1);
    if(!pending?.length)await db.from("security_account_state").update({frozen_case_id:null,frozen_since:null}).eq("user_id",found.accused_id);
   }
   return answer({resolved:true,status:decision});
  }
  if(id==="report-fraud"&&action&&uuid.test(action)&&req.method==="PATCH"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({evidence:z.string().trim().min(30).max(1600)}).strict().safeParse(input.value);
   if(!parsed.success)return denied("DOCUMENTED_EVIDENCE_REQUIRED");
   const {data:reported}=await db.from("community_reports").select("user_id").eq("id",action).maybeSingle();
   if(!reported?.user_id||!await canActOnAccount(db,actor.id,activeRole,reported.user_id))return denied("FORBIDDEN",403);
   const {data,error}=await db.rpc("security_confirm_abusive_report",{p_report:action,p_reason:parsed.data.evidence});
   return error?denied("REPORT_ABUSE_NOT_PROVEN",422):answer({penalty:data});
  }
  if(id==="appeals"&&action&&uuid.test(action)&&req.method==="PATCH"){
   const input=await jsonInput(req);if("error" in input)return input.error!;
   const parsed=z.object({decision:z.enum(["accepted","rejected"]),response:z.string().trim().min(10).max(3000)}).strict().safeParse(input.value);
   if(!parsed.success)return denied("INVALID_DECISION");
   const {data:appeal}=await db.from("security_appeals").select("*").eq("id",action).maybeSingle();
   if(!appeal||appeal.status!=="pending")return denied("APPEAL_NOT_PENDING",409);
   const {data:penaltyActor}=appeal.penalty_id?await db.from("security_penalties").select("user_id").eq("id",appeal.penalty_id).maybeSingle():{data:null};
   const {data:caseActor}=appeal.case_id?await db.from("security_cases").select("accused_id").eq("id",appeal.case_id).maybeSingle():{data:null};
   const appealTarget=penaltyActor?.user_id??caseActor?.accused_id??appeal.author_id;
   if(appealTarget&&!await canActOnAccount(db,actor.id,activeRole,appealTarget))return denied("FORBIDDEN",403);
   if(parsed.data.decision==="accepted"&&appeal.penalty_id){
    const {data:penalty}=await db.from("security_penalties").select("*").eq("id",appeal.penalty_id).maybeSingle();
    if(penalty&&penalty.status==="active"){
     const {error}=await db.from("security_penalties").update({status:"revoked"}).eq("id",penalty.id);
     if(error)return denied("PENALTY_UPDATE_FAILED",503);
     if(penalty.user_id){
      const {data:other}=await db.from("security_penalties").select("id,ends_at").eq("user_id",penalty.user_id).eq("status","active").order("created_at",{ascending:false}).limit(20);
      const active=(other??[]).filter(p=>!p.ends_at||Date.parse(p.ends_at)>Date.now());
      await db.from("security_account_state").update({permanently_banned:active.some(p=>!p.ends_at),banned_until:active.filter(p=>p.ends_at).sort((a,b)=>Date.parse(b.ends_at!)-Date.parse(a.ends_at!))[0]?.ends_at??null}).eq("user_id",penalty.user_id);
     }
    }
   }
   const {error}=await db.from("security_appeals").update({status:parsed.data.decision,response:parsed.data.response,reviewed_by:actor.id,reviewed_at:new Date().toISOString()}).eq("id",appeal.id);
   return error?denied("APPEAL_REVIEW_FAILED",503):answer({status:parsed.data.decision});
  }
  return denied("NOT_FOUND",404);
 }catch{return denied("SECURITY_CENTER_UNAVAILABLE",503);}
}
