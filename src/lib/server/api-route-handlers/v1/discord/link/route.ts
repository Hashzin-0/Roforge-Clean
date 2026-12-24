import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";
import { discordDb,digest } from "@/lib/server/discord-bridge";
import { readBoundedJson } from "@/lib/server/request-guard";
import { setProjectMemory } from "@/lib/server/discord-project-memory";
import { planningAction } from "@/lib/server/discord-planning";
import { sealDiscordToken, verifiedTokenExpiry } from "@/lib/server/discord-delegation";
import { checkRateLimit } from "@/lib/server/rate-limit";
const input=z.object({action:z.enum(["create","status","unlink","renew","memory","project_memory"]),
 enabled:z.boolean().optional(),autoApprove:z.boolean().optional(),clear:z.boolean().optional(),project:z.string().uuid().optional(),offset:z.number().int().min(0).max(100000).optional()}).strict();
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest){
  const token=request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]{20,4096})$/i)?.[1];
  if(!token)return reply({error:"UNAUTHORIZED"},401);
  const auth=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user)return reply({error:"UNAUTHORIZED"},401);
  if(!checkRateLimit("discord-link:"+user.id,15,60000).allowed)return reply({error:"RATE_LIMITED"},429);
  const body=await readBoundedJson(request,1024);
  if(!body.ok)return body.response;
  const parsed=input.safeParse(body.data);
  if(!parsed.success)return reply({error:"INVALID_INPUT"},400);
  try{
    const db=discordDb();
    if(parsed.data.action==="memory"||parsed.data.action==="project_memory"){
      const {data:account,error}=await db.from("discord_accounts").select("discord_id").eq("user_id",user.id).maybeSingle();
      if(error)throw error;
      if(parsed.data.action==="memory"){
        if(!account)return reply({error:"ACCOUNT_NOT_LINKED"},404);
        if(parsed.data.autoApprove!==undefined){
          const setting=await db.from("discord_account_settings").upsert({user_id:user.id,auto_approve:parsed.data.autoApprove});
          if(setting.error)throw setting.error;
        }
        const r=await planningAction({op:"memory_set",user:account.discord_id,enabled:parsed.data.enabled,clear:parsed.data.clear});
        return reply(r.body,r.status);
      }
      if(!parsed.data.project||parsed.data.enabled===undefined)return reply({error:"INVALID_INPUT"},400);
      const project=await db.from("ui_projects").select("id").eq("id",parsed.data.project).eq("owner_id",user.id).maybeSingle();
      if(project.error)throw project.error;if(!project.data)return reply({error:"NOT_FOUND"},404);
      await setProjectMemory(project.data.id,parsed.data.enabled);return reply({ok:true});
    }
    if(parsed.data.action==="renew"){
      const delegated_token=sealDiscordToken(token,user.id),token_expires_at=verifiedTokenExpiry(token);
      const result=await db.from("discord_accounts").update({delegated_token,token_expires_at}).eq("user_id",user.id).select("discord_id").maybeSingle();
      if(result.error)throw result.error;
      if(!result.data)return reply({error:"ACCOUNT_NOT_LINKED"},404);
      return reply({ok:true,tokenExpiresAt:token_expires_at});
    }
    if(parsed.data.action==="create"){
      const delegated_token=sealDiscordToken(token,user.id),token_expires_at=verifiedTokenExpiry(token);
      const code=randomBytes(24).toString("base64url");
      const old=await db.from("discord_link_codes").delete().eq("user_id",user.id);
      if(old.error)throw old.error;
      const {error}=await db.from("discord_link_codes").insert({digest:digest(code),user_id:user.id,delegated_token,token_expires_at,expires_at:new Date(Date.now()+600000).toISOString()});
      if(error)throw error;
      return reply({code,expiresIn:600});
    }
    if(parsed.data.action==="unlink"){
      const {error}=await db.from("discord_accounts").delete().eq("user_id",user.id);
      if(error)throw error;
      const codes=await db.from("discord_link_codes").delete().eq("user_id",user.id);
      if(codes.error)throw codes.error;
      return reply({ok:true});
    }
    const [account,drafts]=await Promise.all([
      db.from("discord_accounts").select("discord_id,token_expires_at").eq("user_id",user.id).maybeSingle(),
      db.from("discord_voice_drafts").select("id,title,elements,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(10)
    ]);
    if(account.error||drafts.error)throw new Error("DATABASE_ERROR");
    const [memory,projects,accountSettings]=await Promise.all([
      account.data?db.from("discord_memory_settings").select("memory_enabled").eq("discord_id",account.data.discord_id).maybeSingle():Promise.resolve({data:null,error:null}),
      db.from("ui_projects").select("id,name").eq("owner_id",user.id).order("updated_at",{ascending:false}).range(parsed.data.offset??0,(parsed.data.offset??0)+99),
      db.from("discord_account_settings").select("auto_approve").eq("user_id",user.id).maybeSingle()
    ]);
    if(memory.error||projects.error||accountSettings.error)throw new Error("DATABASE_ERROR");
    const ids=(projects.data??[]).map(p=>p.id);
    const configs=ids.length?await db.from("discord_project_settings").select("project_id,shared_memory").in("project_id",ids):{data:[],error:null};
    if(configs.error)throw configs.error;
    return reply({nextOffset:(projects.data?.length??0)===100?(parsed.data.offset??0)+100:null,memoryEnabled:memory.data?.memory_enabled??true,autoApprove:accountSettings.data?.auto_approve??true,
      projects:(projects.data??[]).map(p=>({...p,sharedMemory:configs.data?.find(c=>c.project_id===p.id)?.shared_memory??true})),
      discordId:account.data?.discord_id??null,tokenExpiresAt:account.data?.token_expires_at??null,drafts:drafts.data??[]});
  }catch{return reply({error:"DATABASE_UNAVAILABLE"},503);}
}
