import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bridgeAuthorized, discordDb, digest } from "@/lib/server/discord-bridge";
import { watchAction, watchInput } from "@/lib/server/discord-watches";
import { collaborationAction, collaborationInput } from "@/lib/server/discord-collaboration";
import { planningAction, planningInput } from "@/lib/server/discord-planning";
import { discordTools } from "@/lib/server/discord-tool-gateway";
import { readBoundedJson } from "@/lib/server/request-guard";
const id=z.string().regex(/^\d{17,20}$/);
const guild=z.object({guildId:id});
const person=guild.extend({discordId:id});
const input=z.discriminatedUnion("action",[
  guild.extend({action:z.literal("policy"),enabled:z.boolean()}),
  guild.extend({action:z.literal("holds")}),
  person.extend({action:z.literal("status")}),
  person.extend({action:z.literal("consent"),accepted:z.boolean()}),
  person.extend({action:z.literal("hold"),channelId:id,muted:z.boolean(),deafened:z.boolean()}),
  person.extend({action:z.literal("release")}),
  person.extend({action:z.literal("connect_start"),channelId:id}),
  z.object({action:z.literal("claim"),discordId:id,code:z.string().regex(/^[A-Za-z0-9_-]{32}$/)}),
  z.object({action:z.literal("draft"),discordId:id,title:z.string().trim().min(1).max(120),elements:z.array(z.string().max(120)).max(30)}),
  z.object({action:z.literal("tools"),discordId:id}),
  z.object({action:z.literal("tool_prepare"),discordId:id,name:z.string().regex(/^[a-z][a-z0-9_]{0,63}$/),args:z.record(z.string(),z.unknown())}),
  z.object({action:z.literal("tool_confirm"),discordId:id,code:z.string().regex(/^[A-Za-z0-9_-]{32}$/)}),
  z.object({action:z.literal("watch"),data:watchInput}),
  z.object({action:z.literal("collaboration"),data:collaborationInput}),
  z.object({action:z.literal("planning"),data:planningInput}),
  z.object({action:z.literal("ping")})
]);
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
function checked<T extends {error:unknown}>(result:T):T {if(result.error)throw new Error("DATABASE_ERROR");return result;}
export async function POST(request:NextRequest) {
  if(!bridgeAuthorized(request.headers.get("authorization"),process.env.ROFORGE_BOT_SHARED_SECRET))return reply({error:"UNAUTHORIZED"},401);
  const body=await readBoundedJson(request,524288);
  if(!body.ok)return body.response;
  const parsed=input.safeParse(body.data);
  if(!parsed.success)return reply({error:"INVALID_INPUT"},400);
  const p=parsed.data;
  try {
    const db=discordDb();
    if(p.action==="tools"||p.action==="tool_prepare"||p.action==="tool_confirm"){
      const result=await discordTools(request,db,p);
      return reply(result.body,result.status);
    }
    if(p.action==="watch"){const r=await watchAction(request,p.data);return reply(r.body,r.status);}
    if(p.action==="collaboration"){const r=await collaborationAction(request,p.data);return reply(r.body,r.status);}
    if(p.action==="planning"){const r=await planningAction(p.data);return reply(r.body,r.status);}
    if(p.action==="ping")return reply({ok:true,consentVersion:2});
    if(p.action==="holds"){
      const rows=checked(await db.from("discord_voice_holds").select("discord_id").eq("guild_id",p.guildId));
      return reply({discordIds:(rows.data??[]).map(row=>row.discord_id)});
    }
    if(p.action==="policy"){
      checked(await db.from("discord_voice_policies").upsert({guild_id:p.guildId,enabled:p.enabled,updated_at:new Date().toISOString()}));
      return reply({ok:true});
    }
    if(p.action==="status"){
      const [policy,consent,hold,account]=await Promise.all([
        db.from("discord_voice_policies").select("enabled").eq("guild_id",p.guildId).maybeSingle(),
        db.from("discord_voice_consents").select("version").eq("guild_id",p.guildId).eq("discord_id",p.discordId).maybeSingle(),
        db.from("discord_voice_holds").select("channel_id,muted,deafened").eq("guild_id",p.guildId).eq("discord_id",p.discordId).maybeSingle(),
        db.from("discord_accounts").select("user_id").eq("discord_id",p.discordId).maybeSingle()
      ]);
      return reply({enabled:checked(policy).data?.enabled===true,consented:checked(consent).data?.version===2,
        hold:checked(hold).data??null,linked:!!checked(account).data});
    }
    if(p.action==="consent"){
      if(p.accepted)checked(await db.from("discord_voice_consents").upsert({guild_id:p.guildId,discord_id:p.discordId,version:2,consented_at:new Date().toISOString()}));
      else checked(await db.from("discord_voice_consents").delete().eq("guild_id",p.guildId).eq("discord_id",p.discordId));
      return reply({ok:true});
    }
    if(p.action==="hold"){
      // Insert only. Never overwrite the original state while a hold exists.
      checked(await db.from("discord_voice_holds").insert({guild_id:p.guildId,discord_id:p.discordId,channel_id:p.channelId,muted:p.muted,deafened:p.deafened}));
      return reply({ok:true});
    }
    if(p.action==="release"){
      checked(await db.from("discord_voice_holds").delete().eq("guild_id",p.guildId).eq("discord_id",p.discordId));
      return reply({ok:true});
    }
    if(p.action==="connect_start"){
      const ticket=randomBytes(32).toString("base64url");
      // Replace older invitations for this Discord identity.
      checked(await db.from("discord_connect_tickets").delete().eq("discord_id",p.discordId));
      checked(await db.from("discord_connect_tickets").insert({
        digest:digest(ticket),discord_id:p.discordId,guild_id:p.guildId,channel_id:p.channelId,
        expires_at:new Date(Date.now()+600000).toISOString()
      }));
      return reply({ticket,expiresIn:600});
    }
    if(p.action==="claim"){
      const code=checked(await db.from("discord_link_codes").delete().eq("digest",digest(p.code))
        .gt("expires_at",new Date().toISOString()).select("user_id,delegated_token,token_expires_at").maybeSingle());
      if(!code.data)return reply({error:"INVALID_OR_EXPIRED_CODE"},400);
      const result=await db.from("discord_accounts").insert({discord_id:p.discordId,user_id:code.data.user_id,delegated_token:code.data.delegated_token,token_expires_at:code.data.token_expires_at});
      if(result.error)return reply({error:"ALREADY_LINKED"},409);
      return reply({ok:true});
    }
    if(p.action==="draft"){
      const account=checked(await db.from("discord_accounts").select("user_id").eq("discord_id",p.discordId).maybeSingle());
      if(!account.data)return reply({error:"ACCOUNT_NOT_LINKED"},403);
      const draft=checked(await db.from("discord_voice_drafts").insert({user_id:account.data.user_id,title:p.title,elements:p.elements}).select("id").single());
      return reply({id:draft.data?.id,savedToRoforge:true});
    }
  }catch{return reply({error:"BRIDGE_UNAVAILABLE"},503);}
  return reply({error:"INVALID_ACTION"},400);
}
