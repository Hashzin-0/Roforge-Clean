import type {SupabaseClient} from "@supabase/supabase-js";
import {canAccessAdminTab,type AdminData,type DashboardTab} from "@/lib/admin/navigation";
import {roleRank,type StaffRole} from "@/lib/team/role-rules";

export type TrainingRun={id:string;status:string;cycle:number;config:{engine:string;dataset:string;mode?:string;executor?:string};metrics:Record<string,unknown>;hardware:Record<string,unknown>;error:string|null};

/** Shared server-only read path. Pass the verified actor role, never a client-supplied role. */
export async function readTrainingRuns(db:SupabaseClient,role:StaffRole):Promise<TrainingRun[]|null>{
 if(roleRank(role)<3)return null;
 const {data,error}=await db.from("training_runs").select("id,config,status,cycle,metrics,hardware,error,created_at,updated_at").order("created_at",{ascending:false}).limit(30);
 if(error)throw new Error("Fila indisponível. Aplique a migration.");
 return (data??[]) as TrainingRun[];
}
export async function readAdminArea(db:SupabaseClient,role:StaffRole,area:DashboardTab):Promise<AdminData|null>{
 if(!canAccessAdminTab(role,area))return null;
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
    return {counts:Object.fromEntries(counts)};
   }
   const source:Record<Exclude<DashboardTab,"overview">,{table:string;fields:string;order:string}>={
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
   const item=source[area];
   const query=db.from(item.table).select(item.fields).order(item.order,{ascending:false}).limit(100);
   const {data,error}=await query;
   if(error)throw new Error("ADMIN_DATA_UNAVAILABLE");
   const rows=(data??[]) as unknown as Record<string,unknown>[];
   if(["applications","members","bans"].includes(area)&&rows.length){
    const ids=[...new Set(rows.map(x=>String(x.user_id??"")).filter(Boolean))];
    const {data:profiles}=await db.from("profiles").select("id,display_name,username").in("id",ids).limit(100);
    const byId=new Map((profiles??[]).map(p=>[p.id,{display_name:p.display_name,username:p.username}]));
    return {results:rows.map(x=>({...x,...(byId.get(String(x.user_id))??{})}))};
   }
   return {results:rows};
}
