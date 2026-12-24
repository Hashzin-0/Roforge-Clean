import {NextRequest} from "next/server";
import {z} from "zod";
import {adminClient,actorFrom,answer,denied,jsonInput,guard} from "@/lib/server/community-phase4-core";
import {staffRole} from "@/lib/server/team-roles";
import {restrictWrite} from "@/lib/server/security-access";
export async function handleTeamPublic(req:NextRequest){
 const limit=guard(req);if(limit)return limit;
 const db=adminClient();if(!db)return denied("SERVICE_UNAVAILABLE",503);
 try{
  if(req.method==="GET"){
   const actor=await actorFrom(req);
   const {data,error}=await db.from("team_recruitment_openings").select("role,description,updated_at").eq("is_open",true).order("role");
   if(error)return denied("RECRUITMENT_UNAVAILABLE",503);
   let applications:unknown[]=[];
   if(actor){
    const {data:mine}=await db.from("team_recruitment_applications").select("id,role,status,created_at").eq("user_id",actor.id).order("created_at",{ascending:false});
    applications=mine??[];
   }
   return answer({openings:data??[],applications});
  }
  if(req.method!=="POST")return denied("METHOD_NOT_ALLOWED",405);
  const actor=await actorFrom(req);
  if(!actor)return denied("AUTH_REQUIRED",401);
  const restriction=await restrictWrite(db,actor.id);
  if(restriction)return restriction;
  const {data:account}=await db.auth.admin.getUserById(actor.id);
  if(!account?.user?.email_confirmed_at)return denied("CONFIRMED_ACCOUNT_REQUIRED",403);
  if(await staffRole(db,actor.id))return denied("ALREADY_TEAM_MEMBER",409);
  const input=await jsonInput(req);if("error" in input)return input.error!;
  const parsed=z.object({role:z.enum(["admin","moderator","reviewer"]),motivation:z.string().trim().min(30).max(2500)}).strict().safeParse(input.value);
  if(!parsed.success)return denied("INVALID_APPLICATION",400);
  const {data:opening}=await db.from("team_recruitment_openings").select("is_open").eq("role",parsed.data.role).maybeSingle();
  if(!opening?.is_open)return denied("RECRUITMENT_CLOSED",409);
  const {data,error}=await db.from("team_recruitment_applications").insert({user_id:actor.id,...parsed.data}).select("id,status").single();
  if(error)return denied(error.code==="23505"?"APPLICATION_ALREADY_SUBMITTED":"APPLICATION_FAILED",error.code==="23505"?409:503);
  return answer({application:data},201);
 }catch{return denied("TEAM_SERVICE_UNAVAILABLE",503);}
}
