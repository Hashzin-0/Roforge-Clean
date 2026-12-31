import type {NextRequest} from "next/server";
import {actorFrom,adminClient} from "@/lib/server/community-phase4-core";
import {staffRole} from "@/lib/server/team-roles";
import {accountState,blocked} from "@/lib/server/security-access";
import {checkRateLimit} from "@/lib/server/rate-limit";
import {getRateLimitKey} from "@/lib/server/request-guard";

/**
 * Supabase getUser verifies the bearer, then the private staff table and
 * security restrictions are checked. Client metadata and query parameters
 * cannot grant access. Preview is read-only: no identity, role or payload
 * is returned, and a shared CDN must never cache authorization.
 */
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(req:NextRequest):Promise<Response>{
  if(!checkRateLimit("admin-virada-preview:"+getRateLimitKey(req),45,60_000).allowed)return response(429);
  try{
    const actor=await actorFrom(req);
    if(!actor)return response(401);
    const db=adminClient();if(!db)return response(503);
    const role=await staffRole(db,actor.id);
    if(role!=="admin"&&role!=="owner")return response(403);
    if(blocked(await accountState(db,actor.id)))return response(403);
    return response(204);
  }catch{return response(503);}
}
function response(status:204|401|403|429|503){
  return new Response(null,{status,headers:{
    "Cache-Control":"private, no-store, max-age=0",
    "Vary":"Authorization, Cookie",
    "X-Content-Type-Options":"nosniff",
    "X-Robots-Tag":"noindex, nofollow",
  }});
}

