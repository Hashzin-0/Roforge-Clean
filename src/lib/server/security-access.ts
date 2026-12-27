import {createHmac} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import type {SupabaseClient} from "@supabase/supabase-js";
export type RestrictedState={warnings:number;banned_until:string|null;permanently_banned:boolean;frozen_case_id:string|null;frozen_since:string|null;malware_lock_case_id?:string|null};
export const blocked=(state:RestrictedState|null,now=Date.now())=>!!state&&(state.permanently_banned||!!state.malware_lock_case_id||!!state.banned_until&&Date.parse(state.banned_until)>now);
export async function accountState(db:SupabaseClient,userId:string):Promise<RestrictedState|null>{
 const {data,error}=await db.from("security_account_state").select("warnings,banned_until,permanently_banned,frozen_case_id,frozen_since,malware_lock_case_id").eq("user_id",userId).maybeSingle();
 if(error)throw error;
 return data??null;
}
export async function restrictWrite(db:SupabaseClient,userId:string):Promise<NextResponse|null>{
 const state=await accountState(db,userId);
 if(!blocked(state))return null;
 return NextResponse.json({error:"ACCOUNT_RESTRICTED",restriction:state,appeal_url:"/seguranca/recurso"},{status:423,headers:{"Cache-Control":"no-store"}});
}
export async function restrictPublication(db:SupabaseClient,userId:string):Promise<NextResponse|null>{
 const restriction=await restrictWrite(db,userId);if(restriction)return restriction;
 const {data,error}=await db.from("security_cases").select("id").eq("accused_id",userId)
  .eq("status","pending").eq("publication_hold",true).limit(1).maybeSingle();
 if(error)throw error;
 return data?NextResponse.json({error:"PUBLICATION_FROZEN",message:"Publicações suspensas durante a análise de segurança."},
  {status:423,headers:{"Cache-Control":"no-store"}}):null;
}
export function pseudonymousDigest(req:NextRequest):string{
 const key=process.env.ANTIFRAUD_HMAC_KEY??process.env.SUPABASE_SECRET_KEY??process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)throw new Error("ANTIFRAUD_KEY_NOT_CONFIGURED");
 const source=(req.headers.get("x-forwarded-for")??"").split(",")[0].trim().slice(0,100);
 const ua=(req.headers.get("user-agent")??"").slice(0,160);
 const day=new Date().toISOString().slice(0,10);
 return createHmac("sha256",key).update(day+"|"+source+"|"+ua).digest("hex");
}
export async function flagSuspiciousInteraction(db:SupabaseClient,req:NextRequest,actor:{id:string;created_at?:string},resourceId:string,eventType:"star"|"hype"|"review"|"report"){
 const digest=pseudonymousDigest(req);
 const now=Date.now();
 const young=typeof actor.created_at==="string"&&now-Date.parse(actor.created_at)<10*60_000;
 const since=new Date(now-10*60_000).toISOString();
 const resourceColumn=resourceId.startsWith("catalog:")?"catalog_resource_key":"resource_id";
 const {data:recent,error:readError}=await db.from("security_behavior_events").select("actor_id,event_type").eq(resourceColumn,resourceId).eq("token_digest",digest).gte("created_at",since).limit(40);
 if(readError)throw readError;
 const others=new Set((recent??[]).map(row=>row.actor_id).filter(id=>id&&id!==actor.id));
 const coordinated=young&&others.size>=2;
 const {error}=await db.from("security_behavior_events").insert({actor_id:actor.id,[resourceColumn]:resourceId,event_type:eventType,token_digest:digest,suspicious:coordinated});
 if(error)throw error;
 return {suspicious:coordinated,reason:coordinated?"NEW_ACCOUNT_COORDINATED_PATTERN":null};
}
