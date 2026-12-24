import {loadQuarantine,signQuarantine,reauditQuarantine,verifyQuarantineFiles} from "@/lib/server/admin-quarantine";
import {canApproveAudit} from "@/lib/capabilities/audit-approval";
import {NextRequest} from "next/server";
import {invalidateCommunityCatalog} from "@/lib/server/catalog-cache-invalidation";
import {z} from "zod";
import {adminClient,actorFrom,answer,denied,jsonInput,guard} from "@/lib/server/community-phase4-core";
import {canActOnAccount,canManageRole,roleRank,staffRole,type StaffRole} from "@/lib/server/team-roles";
import {derivePenaltyState} from "@/lib/team/role-rules";
import type {SupabaseClient} from "@supabase/supabase-js";
import {accountState,blocked} from "@/lib/server/security-access";

const uuid=z.string().uuid();
const recruitRole=z.enum(["admin","moderator","reviewer"]);
const href=z.string().trim().min(1).max(500).refine(x=>x.startsWith("/")&&!x.startsWith("//")&&!x.includes("\\")||/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/|$)/i.test(x));
const audit=async(db:SupabaseClient,actor:string,action:string,target?:string,detail:Record<string,unknown>={})=>{
 const {error}=await db.from("team_audit_logs").insert({actor_id:actor,action,target_id:target??null,detail});
 if(error)throw error;
};
const forbidden=()=>denied("NOT_FOUND",404);
const allowedArea=(role:StaffRole,area:string)=>{
 if(["overview","members","users","announcements","openings","applications","logs"].includes(area))return roleRank(role)>=3||area==="overview";
 if(["submissions","reviews","versions","evidence"].includes(area))return roleRank(role)>=1;
 if(["cases","appeals","reports","bans","quarantine"].includes(area))return roleRank(role)>=2;
 if(area==="privacy")return roleRank(role)>=3;
 return false;
};
export async function handleTeamAdmin(req:NextRequest){
 const limit=guard(req);if(limit)return limit;
 const db=adminClient();if(!db)return denied("SERVICE_UNAVAILABLE",503);
 const actor=await actorFrom(req);if(!actor)return forbidden();
 let role:StaffRole|null;
 try{role=await staffRole(db,actor.id);}catch{return denied("SERVICE_UNAVAILABLE",503);}
 if(!role)return forbidden();
 try{if(blocked(await accountState(db,actor.id)))return forbidden();}catch{return forbidden();}
 try{
  if(req.method==="GET"){
   const area=req.nextUrl.searchParams.get("area")||"overview";
   if(!allowedArea(role,area))return forbidden();
   if(area==="overview"){
    const specs=[["publications","community_submissions"],["reviews","community_reviews"],["reports","community_reports"],["cases","security_cases"],["applications","team_recruitment_applications"],["members","team_members"]] as const;
    const counts=await Promise.all(specs.map(async([name,table])=>{
     const {count,error}=await db.from(table).select("id",{head:true,count:"exact"});
     if(error&&name==="members"){
      const r=await db.from("team_members").select("user_id",{head:true,count:"exact"});
      return [name,r.count??0];
     }
     return [name,count??0];
    }));
    return answer({role,counts:Object.fromEntries(counts)});
   }
   if(area==="quarantine"){
    const id=uuid.safeParse(req.nextUrl.searchParams.get("id"));
    const type=req.nextUrl.searchParams.get("type");
    const path=req.nextUrl.searchParams.get("path")??"";
    if(!id.success||(type!=="submission"&&type!=="version")||!path)return denied("INVALID_QUARANTINE_REQUEST");
    const loaded=await loadQuarantine(db,type,id.data);
    if("error" in loaded)return denied(loaded.error,loaded.status);
    const signed=await signQuarantine(db,loaded,path);
    return "error" in signed?denied(signed.error,signed.status):answer({url:signed.url,expires_in:60});
   }
   if(area==="evidence"){
    const id=uuid.safeParse(req.nextUrl.searchParams.get("id"));
    const stage=req.nextUrl.searchParams.get("stage");
    if(!id.success||!["before","after"].includes(stage??""))return denied("INVALID_EVIDENCE");
    const {data:review}=await db.from("community_reviews").select("before_path,after_path").eq("id",id.data).maybeSingle();
    if(!review)return forbidden();
    const {data,error}=await db.storage.from("roforge-community-private").createSignedUrl(stage==="before"?review.before_path:review.after_path,60);
    return error||!data?denied("EVIDENCE_UNAVAILABLE",503):answer({url:data.signedUrl,expires_in:60});
   }
   const source:Record<string,{table:string;fields:string;order:string}>={
    members:{table:"team_members",fields:"user_id,role,assigned_by,created_at",order:"created_at"},
    users:{table:"profiles",fields:"id,username,display_name,created_at",order:"created_at"},
    announcements:{table:"team_announcements",fields:"id,title,body,href,active,priority,created_at",order:"created_at"},
    openings:{table:"team_recruitment_openings",fields:"role,is_open,description,updated_at",order:"updated_at"},
    applications:{table:"team_recruitment_applications",fields:"id,user_id,role,motivation,status,created_at,reviewed_at",order:"created_at"},
    logs:{table:"team_audit_logs",fields:"id,actor_id,action,target_id,detail,created_at",order:"created_at"},
    submissions:{table:"community_submissions",fields:"id,owner_id,title,kind,status,audit_status,audit_summary,roforge_verified,file_manifest,created_at",order:"created_at"},
    reviews:{table:"community_reviews",fields:"id,user_id,submission_id,commentary,status,gemini_triage,created_at",order:"created_at"},
    versions:{table:"community_versions",fields:"id,submission_id,owner_id,version,status,audit_status,audit_summary,file_manifest,created_at",order:"created_at"},
    cases:{table:"security_cases",fields:"id,accused_id,submission_id,version_id,status,reason,resolution_notes,publication_hold,lock_account,created_at",order:"created_at"},
    appeals:{table:"security_appeals",fields:"id,author_id,case_id,penalty_id,explanation,status,response,created_at",order:"created_at"},
    reports:{table:"community_reports",fields:"id,submission_id,user_id,reason,created_at",order:"created_at"},
    bans:{table:"security_penalties",fields:"id,user_id,kind,status,reason,ends_at,created_at",order:"created_at"},
    privacy:{table:"privacy_rights_requests",fields:"id,user_id,kind,message,status,reply,created_at",order:"created_at"}
   };
   const item=source[area];if(!item)return forbidden();
   const query=db.from(item.table).select(item.fields).order(item.order,{ascending:false}).limit(100);
   const {data,error}=await query;
   if(error)return denied("ADMIN_DATA_UNAVAILABLE",503);
   const rows=(data??[]) as unknown as Record<string,unknown>[];
   if(["applications","members","bans"].includes(area)&&rows.length){
    const ids=[...new Set(rows.map(x=>String(x.user_id??"")).filter(Boolean))];
    const {data:profiles}=await db.from("profiles").select("id,display_name,username").in("id",ids).limit(100);
    const byId=new Map((profiles??[]).map(p=>[p.id,{display_name:p.display_name,username:p.username}]));
    return answer({role,results:rows.map(x=>({...x,...(byId.get(String(x.user_id))??{})}))});
   }
   return answer({role,results:rows});
  }
  if(req.method!=="POST")return forbidden();
  const input=await jsonInput(req);if("error" in input)return input.error!;
  const root=z.object({action:z.string().min(2).max(40)}).passthrough().safeParse(input.value);
  if(!root.success)return denied("INVALID_ACTION");
  const a=root.data.action;
  if(a==="opening"){
   const p=z.object({action:z.literal("opening"),role:recruitRole,is_open:z.boolean(),description:z.string().trim().max(1000)}).strict().safeParse(input.value);
   if(!p.success)return denied("INVALID_OPENING");
   if(!canManageRole(role,p.data.role))return forbidden();
   const {error}=await db.from("team_recruitment_openings").update({is_open:p.data.is_open,description:p.data.description,updated_by:actor.id,updated_at:new Date().toISOString()}).eq("role",p.data.role);
   if(error)return denied("OPENING_UPDATE_FAILED",503);
   await audit(db,actor.id,"recruitment_opening",undefined,{role:p.data.role,is_open:p.data.is_open});
   return answer({updated:true});
  }
  if(a==="application"){
   const p=z.object({action:z.literal("application"),id:uuid,decision:z.enum(["accept","reject","revoke"])}).strict().safeParse(input.value);
   if(!p.success)return denied("INVALID_APPLICATION_DECISION");
   const {data:application}=await db.from("team_recruitment_applications").select("id,role,user_id,status").eq("id",p.data.id).maybeSingle();
   if(!application||!canManageRole(role,application.role)||!await canActOnAccount(db,actor.id,role,application.user_id))return forbidden();
   if(p.data.decision==="accept"&&blocked(await accountState(db,application.user_id)))return denied("CANDIDATE_RESTRICTED",409);
   if(p.data.decision==="revoke"){
    if(application.status!=="accepted")return denied("APPLICATION_NOT_ACCEPTED",409);
    const existing=await staffRole(db,application.user_id);
    if(existing===application.role){
     const {error}=await db.from("team_members").delete().eq("user_id",application.user_id).eq("role",application.role);
     if(error)return denied("REVOKE_FAILED",503);
    }
    const {error}=await db.from("team_recruitment_applications").update({status:"revoked",reviewed_by:actor.id,reviewed_at:new Date().toISOString()}).eq("id",application.id);
    if(error)return denied("REVOKE_FAILED",503);
   }else{
    if(application.status!=="pending")return denied("APPLICATION_NOT_PENDING",409);
    const next=p.data.decision==="accept"?"accepted":"rejected";
    const {data:changed,error}=await db.from("team_recruitment_applications").update({status:next,reviewed_by:actor.id,reviewed_at:new Date().toISOString()}).eq("id",application.id).eq("status","pending").select("id");
    if(error||!changed?.length)return denied("APPLICATION_CHANGED",409);
    if(next==="accepted"){
     const {error:e}=await db.from("team_members").upsert({user_id:application.user_id,role:application.role,assigned_by:actor.id,updated_at:new Date().toISOString()},{onConflict:"user_id"});
     if(e){
      await db.from("team_recruitment_applications").update({status:"pending",reviewed_by:null,reviewed_at:null}).eq("id",application.id).eq("status","accepted");
      return denied("STAFF_ASSIGNMENT_FAILED",503);
     }
    }
   }
   await audit(db,actor.id,"recruitment_"+p.data.decision,application.user_id,{role:application.role});
   return answer({updated:true});
  }
  if(a==="member"){
   const p=z.object({action:z.literal("member"),user_id:uuid,role:z.enum(["admin","moderator","reviewer","none"])}).strict().safeParse(input.value);
   if(!p.success)return denied("INVALID_MEMBER_UPDATE");
   if(!await canActOnAccount(db,actor.id,role,p.data.user_id))return forbidden();
   if(p.data.role!=="none"&&!canManageRole(role,p.data.role))return forbidden();
   const {data:account}=await db.auth.admin.getUserById(p.data.user_id);
   if(!account?.user)return denied("USER_NOT_FOUND",404);
   const {error}=p.data.role==="none"?
    await db.from("team_members").delete().eq("user_id",p.data.user_id):
    await db.from("team_members").upsert({user_id:p.data.user_id,role:p.data.role,assigned_by:actor.id,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(error)return denied("MEMBER_UPDATE_FAILED",503);
   if(p.data.role==="none"){
    await db.from("team_recruitment_applications").update({status:"revoked",reviewed_by:actor.id,reviewed_at:new Date().toISOString()}).eq("user_id",p.data.user_id).eq("status","accepted");
   }
   await audit(db,actor.id,"member_role",p.data.user_id,{role:p.data.role});
   return answer({updated:true});
  }
  if(a==="announcement"){
   const p=z.object({action:z.literal("announcement"),id:uuid.optional(),title:z.string().trim().min(5).max(120),body:z.string().trim().min(10).max(900),href,active:z.boolean(),priority:z.number().int().min(-50).max(100)}).strict().safeParse(input.value);
   if(!p.success||roleRank(role)<3)return denied("INVALID_ANNOUNCEMENT");
   const {id,...values}=p.data;
   const row={title:values.title,body:values.body,href:values.href,active:values.active,priority:values.priority,updated_at:new Date().toISOString(),updated_by:actor.id};
   const {error}=id?await db.from("team_announcements").update(row).eq("id",id):await db.from("team_announcements").insert(row);
   if(error)return denied("ANNOUNCEMENT_FAILED",503);
   await audit(db,actor.id,"announcement",id,{title:values.title,active:values.active});
   return answer({updated:true});
  }
  if(a==="reaudit"){
   const p=z.object({action:z.literal("reaudit"),entity:z.enum(["submission","version"]),id:uuid}).strict().safeParse(input.value);
   if(!p.success)return denied("INVALID_REAUDIT");
   const result=await reauditQuarantine(db,p.data.entity,p.data.id);
   if("error" in result)return denied(result.error,result.status);
   try{await audit(db,actor.id,"moderation_reaudit",p.data.id,{entity:p.data.entity,audit_status:result.audit_status});}
   catch{console.error(JSON.stringify({event:"reaudit_log_write_failed",id:p.data.id}));return answer({...result,warning:"AUDIT_LOG_FAILED"});}
   return answer(result);
  }
  if(a==="moderate"){
   const p=z.object({action:z.literal("moderate"),entity:z.enum(["submission","review","version"]),id:uuid,decision:z.enum(["approve","reject"])}).strict().safeParse(input.value);
   if(!p.success)return denied("INVALID_MODERATION");
   const {entity,id,decision}=p.data;
   if(decision==="approve"&&entity!=="review"){
    const holds=await db.from("security_cases").select("id").eq(entity==="submission"?"submission_id":"version_id",id)
     .eq("status","pending").or("publication_hold.eq.true,lock_account.eq.true").limit(1);
    if(holds.error)return denied("SECURITY_STATE_UNAVAILABLE",503);
    if(holds.data?.length)return denied("SECURITY_REVIEW_REQUIRED",409);
    const files=await verifyQuarantineFiles(db,entity,id);
    if(files)return denied(files.error,files.status);
   }
   if(entity==="submission"){
    const {data:entry}=await db.from("community_submissions").select("id,audit_status,audit_summary").eq("id",id).maybeSingle();
    if(!entry)return forbidden();
    if(decision==="approve"&&!canApproveAudit(entry.audit_status,entry.audit_summary))return denied("AUDIT_NOT_CLEAN",422);
    const update:{status:string;published_at:string|null;roforge_verified?:boolean}={
     status:decision==="approve"?"approved":"blocked",published_at:decision==="approve"?new Date().toISOString():null
    };
    update.roforge_verified=decision==="approve";
    const {error}=await db.from("community_submissions").update(update).eq("id",id);
    if(error)return denied("MODERATION_FAILED",503);
   }else if(entity==="review"){
    const {error}=await db.from("community_reviews").update({status:decision==="approve"?"verified":"rejected"}).eq("id",id);
    if(error)return denied("MODERATION_FAILED",503);
   }else{
    const {data:v}=await db.from("community_versions").select("status,audit_status,audit_summary").eq("id",id).maybeSingle();
    if(!v||v.status!=="review")return denied("VERSION_NOT_PENDING",409);
    if(decision==="approve"){
     const {error}=await db.rpc("community_activate_version",{p_version_id:id});
     if(error)return denied(error.message?.includes("VERSION_NOT_PROMOTABLE")?"VERSION_NOT_PROMOTABLE":"VERSION_AUDIT_NOT_CLEAN",
       error.message?.includes("VERSION_NOT_PROMOTABLE")?409:422);
    }else{
     const {error}=await db.from("community_versions").update({status:"blocked"}).eq("id",id);
     if(error)return denied("MODERATION_FAILED",503);
    }
   }
   // Invalidate immediately after the write, even if recording the audit fails.
   if(entity==="submission"||entity==="version")invalidateCommunityCatalog();
   try{
    await audit(db,actor.id,"moderation_"+decision,id,{entity,roforge_verified:entity==="submission"&&decision==="approve"});
   }catch{
    console.error(JSON.stringify({event:"moderation_audit_write_failed",entity,id}));
    return answer({updated:true,warning:"MODERATION_AUDIT_LOG_FAILED"});
   }
   return answer({updated:true});
  }
  if(a==="ban"||a==="unban"){
   const p=z.object({action:z.enum(["ban","unban"]),user_id:uuid,reason:z.string().trim().min(12).max(1000),hours:z.number().int().min(0).max(8760).optional()}).strict().safeParse(input.value);
   if(!p.success||roleRank(role)<2)return forbidden();
   if(!await canActOnAccount(db,actor.id,role,p.data.user_id))return forbidden();
   const {data:account}=await db.auth.admin.getUserById(p.data.user_id);if(!account?.user)return forbidden();
   if(a==="ban"){
    const end=!p.data.hours?null:new Date(Date.now()+p.data.hours*3600000).toISOString();
    const {error}=await db.from("security_penalties").insert({user_id:p.data.user_id,kind:"other",status:"active",reason:p.data.reason,warning_number:0,ends_at:end});
    if(error)return denied("BAN_FAILED",503);
    // A new short ban must never clear an existing longer or permanent ban.
    const {data:penalties,error:loadError}=await db.from("security_penalties").select("ends_at").eq("user_id",p.data.user_id).eq("status","active").limit(200);
    if(loadError)return denied("BAN_STATE_FAILED",503);
    const state=derivePenaltyState((penalties??[]).map(x=>({ends_at:x.ends_at})));
    const {error:stateError}=await db.from("security_account_state").upsert({user_id:p.data.user_id,...state,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(stateError)return denied("BAN_STATE_FAILED",503);
   }else{
    const {error}=await db.from("security_penalties").update({status:"revoked"}).eq("user_id",p.data.user_id).eq("status","active");
    if(error)return denied("UNBAN_FAILED",503);
    const {error:e}=await db.from("security_account_state").upsert({user_id:p.data.user_id,permanently_banned:false,banned_until:null,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(e)return denied("UNBAN_FAILED",503);
   }
   await audit(db,actor.id,a,p.data.user_id,{reason:p.data.reason,hours:p.data.hours??0});
   return answer({updated:true});
  }
  if(a==="case"){
   const p=z.object({action:z.literal("case"),id:uuid,decision:z.enum(["approved","malicious","dismissed"]),notes:z.string().trim().min(8).max(3000)}).strict().safeParse(input.value);
   if(!p.success||roleRank(role)<2)return forbidden();
   const {data:found}=await db.from("security_cases").select("*").eq("id",p.data.id).maybeSingle();
   if(!found||found.status!=="pending")return denied("CASE_NOT_PENDING",409);
   if(found.accused_id&&!await canActOnAccount(db,actor.id,role,found.accused_id))return forbidden();
   if(found.submission_id){
    const {data:entry}=await db.from("community_submissions").select("audit_status,audit_summary").eq("id",found.submission_id).maybeSingle();
    if(p.data.decision==="approved"&&!canApproveAudit(entry?.audit_status,entry?.audit_summary))return denied("AUDIT_NOT_CLEAN",422);
    const {error}=await db.from("community_submissions").update({status:p.data.decision==="approved"?"approved":"blocked",published_at:p.data.decision==="approved"?new Date().toISOString():null}).eq("id",found.submission_id);
    if(error)return denied("CASE_FAILED",503);
   }
   if(found.version_id){
    const {data:version}=await db.from("community_versions").select("status,audit_status,audit_summary").eq("id",found.version_id).maybeSingle();
    if(!version)return forbidden();
    if(p.data.decision==="approved"){
     if(!canApproveAudit(version.audit_status,version.audit_summary))return denied("AUDIT_NOT_CLEAN",422);
     const {error}=await db.rpc("community_activate_version",{p_version_id:found.version_id});
     if(error)return denied(error.message?.includes("VERSION_NOT_PROMOTABLE")?"VERSION_NOT_PROMOTABLE":"VERSION_AUDIT_NOT_CLEAN",
       error.message?.includes("VERSION_NOT_PROMOTABLE")?409:422);
    }else{
     const {error}=await db.from("community_versions").update({status:"blocked"}).eq("id",found.version_id);
     if(error)return denied("CASE_FAILED",503);
    }
   }
   if(p.data.decision==="malicious"&&found.accused_id){
    const {error}=await db.rpc("security_confirm_malicious",{p_user:found.accused_id,p_case:found.id,p_reason:p.data.notes});
    if(error)return denied("PENALTY_FAILED",503);
   }
   const {error}=await db.from("security_cases").update({status:p.data.decision,resolution_notes:p.data.notes,resolved_by:actor.id,resolved_at:new Date().toISOString()}).eq("id",found.id);
   if(error)return denied("CASE_FAILED",503);
   await audit(db,actor.id,"case_"+p.data.decision,found.accused_id??undefined,{case_id:found.id});
   if(found.submission_id)invalidateCommunityCatalog();
   return answer({updated:true});
  }
  if(a==="appeal"){
   const p=z.object({action:z.literal("appeal"),id:uuid,decision:z.enum(["accepted","rejected"]),response:z.string().trim().min(10).max(3000)}).strict().safeParse(input.value);
   if(!p.success||roleRank(role)<2)return forbidden();
   const {data:item}=await db.from("security_appeals").select("*").eq("id",p.data.id).maybeSingle();
   if(!item||item.status!=="pending")return denied("APPEAL_NOT_PENDING",409);
   const {data:penalty}=item.penalty_id?await db.from("security_penalties").select("user_id").eq("id",item.penalty_id).maybeSingle():{data:null};
   const {data:caseRow}=item.case_id?await db.from("security_cases").select("accused_id").eq("id",item.case_id).maybeSingle():{data:null};
   const target=penalty?.user_id??caseRow?.accused_id??item.author_id;
   if(target&&!await canActOnAccount(db,actor.id,role,target))return forbidden();
   if(p.data.decision==="accepted"&&item.penalty_id){
    const {error}=await db.from("security_penalties").update({status:"revoked"}).eq("id",item.penalty_id).eq("status","active");
    if(error)return denied("APPEAL_FAILED",503);
    if(target){
     const {data:remaining}=await db.from("security_penalties").select("ends_at").eq("user_id",target).eq("status","active").limit(100);
     const active=(remaining??[]).filter(x=>!x.ends_at||Date.parse(x.ends_at)>Date.now());
     await db.from("security_account_state").update({permanently_banned:active.some(x=>!x.ends_at),banned_until:active.filter(x=>x.ends_at).sort((a,b)=>Date.parse(b.ends_at)-Date.parse(a.ends_at))[0]?.ends_at??null}).eq("user_id",target);
    }
   }
   const {error}=await db.from("security_appeals").update({status:p.data.decision,response:p.data.response,reviewed_by:actor.id,reviewed_at:new Date().toISOString()}).eq("id",item.id);
   if(error)return denied("APPEAL_FAILED",503);
   await audit(db,actor.id,"appeal_"+p.data.decision,target??undefined,{appeal_id:item.id});
   return answer({updated:true});
  }
  if(a==="privacy"){
   const p=z.object({action:z.literal("privacy"),id:uuid,status:z.enum(["processing","fulfilled","rejected"]),reply:z.string().trim().min(10).max(3000)}).strict().safeParse(input.value);
   if(!p.success||roleRank(role)<3)return forbidden();
   const {error}=await db.from("privacy_rights_requests").update({status:p.data.status,reply:p.data.reply,resolved_at:new Date().toISOString()}).eq("id",p.data.id);
   if(error)return denied("PRIVACY_UPDATE_FAILED",503);
   await audit(db,actor.id,"privacy_"+p.data.status,undefined,{request_id:p.data.id});
   return answer({updated:true});
  }
  return forbidden();
 }catch{return denied("ADMIN_ACTION_FAILED",503);}
}
