import {NextRequest,NextResponse} from "next/server";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from "@/lib/supabase/config";
import {readBoundedJson,getRateLimitKey} from "@/lib/server/request-guard";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {resolveResource,type Resource} from "@/lib/community/resource-keys";
export type DB=SupabaseClient;
export type User={id:string;app_metadata:Record<string,unknown>};
export type Namespace="v1"|"v3"|"v3.5";
export const answer=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export const denied=(code:string,status=400)=>answer({error:code},status);
export const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function adminClient():DB|null{
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 return key?createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
}
export async function actorFrom(req:NextRequest):Promise<User|null>{
 const token=(req.headers.get("authorization")??"").match(/^Bearer ([-_A-Za-z0-9.]+)$/i)?.[1];
 if(!token)return null;
 const client=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await client.auth.getUser(token);
 return error||!data.user?null:{id:data.user.id,app_metadata:data.user.app_metadata??{}};
}
export const isAdmin=(actor:User|null)=>actor?.app_metadata?.roforge_role==="admin";
export const isOwner=(actor:User|null,resource:Resource)=>!!actor&&(resource.owner_id===actor.id||isAdmin(actor));
export async function canManageResource(db:DB,actor:User|null,resource:Resource):Promise<boolean>{
 if(!actor)return false;
 if(isOwner(actor,resource))return true;
 if(!resource.author||!resource.key.startsWith("catalog:"))return false;
 const {data:staff}=await db.from("team_members").select("role").eq("user_id",actor.id).maybeSingle();
 if(staff?.role==="owner"||staff?.role==="admin")return true;
 const {data:profile}=await db.from("catalog_author_profiles").select("manager_id").eq("author",resource.author).maybeSingle();
 return profile?.manager_id===actor.id;
}
export async function requireOwnedResource(db:DB,actor:User|null,key:string):Promise<Resource|null>{
 if(!actor)return null;
 const resource=await resolveResource(db,key);
 return resource&&await canManageResource(db,actor,resource)?resource:null;
}
export async function jsonInput(req:NextRequest){
 const payload=await readBoundedJson(req,9_000_000);
 return payload.ok?{value:payload.data}:{error:payload.response};
}
export function guard(req:NextRequest){
 const x=checkRateLimit("community-phase4:"+getRateLimitKey(req),35,60_000);
 return x.allowed?null:denied("RATE_LIMITED",429);
}
export function relevantNamespace(namespace:Namespace,resource:Resource){
 return namespace==="v1"||namespace==="v3"&&resource.kind!=="asset"||namespace==="v3.5"&&resource.kind==="asset";
}
