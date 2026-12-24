import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from "@/lib/supabase/config";
import {adminClient} from "@/lib/server/community-phase4-core";
import {accountState,blocked} from "@/lib/server/security-access";
import type {SupabaseClient} from "@supabase/supabase-js";
import {roleRank,canManageRole,type StaffRole} from "@/lib/team/role-rules";
export {roleRank,canManageRole};
export type {StaffRole};

export async function staffRole(db:SupabaseClient,id:string):Promise<StaffRole|null>{
 const {data,error}=await db.from("team_members").select("role").eq("user_id",id).maybeSingle();
 if(error)throw error;
 return (data?.role as StaffRole|undefined)??null;
}
export async function canActOnAccount(db:SupabaseClient,actorId:string,role:StaffRole,targetId:string){
 return actorId!==targetId&&roleRank(role)>roleRank(await staffRole(db,targetId));
}
export async function serverTeamSession():Promise<{id:string;role:StaffRole}|null>{
 const store=await cookies();
 const client=createServerClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
  cookies:{getAll(){return store.getAll();},setAll(){ /* Server Components cannot mutate cookies. */ }}
 });
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user)return null;
 const db=adminClient();
 if(!db)return null;
 const role=await staffRole(db,user.id).catch(()=>null);
 if(!role)return null;
 try{if(blocked(await accountState(db,user.id)))return null;}catch{return null;}
 return {id:user.id,role};
}
