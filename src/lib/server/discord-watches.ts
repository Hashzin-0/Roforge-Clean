import { z } from "zod";
import { NextRequest } from "next/server";
import { discordDb } from "./discord-bridge";
import { discordTools } from "./discord-tool-gateway";
const user=z.string().regex(/^\d{17,20}$/),task=z.string().uuid();
export const watchInput=z.discriminatedUnion("op",[
 z.object({op:z.literal("add"),user,task}),z.object({op:z.literal("remove"),user,task}),
 z.object({op:z.literal("list"),user}),z.object({op:z.literal("due")}),
 z.object({op:z.literal("finish"),user,task})
]);
type Input=z.infer<typeof watchInput>;
export async function watchAction(request:NextRequest,p:Input){
 const db=discordDb(),ok=(body:unknown)=>({status:200,body});
 if(p.op==="due"){
  const now=new Date().toISOString();
  const {data,error}=await db.from("discord_task_watches").select("discord_id,task_id,next_check").lte("next_check",now).limit(20);
  if(error)throw error;
  const claimed=[];
  for(const row of data??[]){
   const r=await db.from("discord_task_watches").update({next_check:new Date(Date.now()+60000).toISOString()})
    .eq("discord_id",row.discord_id).eq("task_id",row.task_id).eq("next_check",row.next_check).select("discord_id,task_id").maybeSingle();
   if(r.error)throw r.error;if(r.data)claimed.push(r.data);
  }
  return ok({watches:claimed});
 }
 if(p.op==="list"){
  const r=await db.from("discord_task_watches").select("task_id").eq("discord_id",p.user);
  if(r.error)throw r.error;return ok({watches:r.data});
 }
 if(p.op==="remove"||p.op==="finish"){
  const r=await db.from("discord_task_watches").delete().eq("discord_id",p.user).eq("task_id",p.task);
  if(r.error)throw r.error;return ok({ok:true});
 }
 const check=await discordTools(request,db,{action:"tool_prepare",discordId:p.user,name:"get_task_status",args:{task_ids:[p.task]}});
 if(check.status!==200)return check;
 const result=check.body as {result?:{content?:Array<{text:string}>;isError?:boolean}};
 let payload: {tasks?:unknown[]}|undefined;
 try{payload=JSON.parse(result.result?.content?.[0]?.text??"");}catch{}
 if(result.result?.isError||!payload?.tasks?.length)return {status:404,body:{error:"TASK_NOT_FOUND"}};
 const r=await db.from("discord_task_watches").upsert({discord_id:p.user,task_id:p.task,next_check:new Date().toISOString()});
 if(r.error)throw r.error;return ok({ok:true});
}
