import { z } from "zod";
import { discordDb } from "./discord-bridge";
const snow=z.string().regex(/^\d{17,20}$/);
const uid=z.string().uuid();
const short=z.string().trim().min(1).max(2000);
export const planningInput=z.discriminatedUnion("op",[
 z.object({op:z.literal("memory_get"),user:snow}),
 z.object({op:z.literal("memory_set"),user:snow,enabled:z.boolean().optional(),clear:z.boolean().optional()}),
 z.object({op:z.literal("memory_add"),user:snow,epoch:z.number().int().nonnegative(),request:short,reply:z.string().max(2000)}),
 z.object({op:z.literal("list"),user:snow,guild:snow}),
 z.object({op:z.literal("create"),user:snow,guild:snow,title:z.string().trim().min(1).max(120),privateChat:z.boolean()}),
 z.object({op:z.literal("get"),user:snow,guild:snow,id:uid}),
 z.object({op:z.literal("members"),user:snow,guild:snow,id:uid,add:z.array(snow).max(100),remove:z.array(snow).max(100)}),
 z.object({op:z.literal("contribute"),user:snow,guild:snow,id:uid,text:short}),
 z.object({op:z.literal("summary"),user:snow,guild:snow,id:uid,revision:z.number().int().nonnegative(),summary:z.string().max(4000)}),
 z.object({op:z.literal("leave"),user:snow,guild:snow,id:uid}),
 z.object({op:z.literal("close"),user:snow,guild:snow,id:uid})
]);
type Input=z.infer<typeof planningInput>;
export function planAccess(plan:{owner_id:string;member_ids:string[]},user:string){
 return {member:plan.owner_id===user||plan.member_ids.includes(user),owner:plan.owner_id===user};
}
export async function planningAction(p:Input):Promise<{status:number;body:unknown}>{
 const db=discordDb(), ok=(body:unknown)=>({status:200,body}), fail=(error:string,status=403)=>({status,body:{error}});
 if(p.op.startsWith("memory_")){
  const m=p as Extract<Input,{op:"memory_get"|"memory_set"|"memory_add"}>;
  for(let attempt=0;attempt<4;attempt++){
   const {data:row,error}=await db.from("discord_memory_settings").select("*").eq("discord_id",m.user).maybeSingle();
   if(error)throw error;
   if(m.op==="memory_get")return ok({enabled:row?.memory_enabled??true,epoch:row?.epoch??0,history:row?.memory_enabled===false?[]:row?.history??[]});
   if(m.op==="memory_add"&&(row?.memory_enabled===false||m.epoch!==(row?.epoch??0)))return ok({ok:true});
   const history=m.op==="memory_set"?(m.clear||m.enabled===false?[]:row?.history??[]):
    [...(row?.history??[]),{request:m.request,reply:m.reply,at:new Date().toISOString()}].slice(-24);
   const patch={memory_enabled:m.op==="memory_set"?(m.enabled??row?.memory_enabled??true):row?.memory_enabled??true,
    epoch:(row?.epoch??0)+(m.op==="memory_set"&&(m.clear||m.enabled===false)?1:0),history,revision:(row?.revision??0)+1};
   const result=row?await db.from("discord_memory_settings").update(patch).eq("discord_id",m.user).eq("revision",row.revision).select("discord_id").maybeSingle()
     :await db.from("discord_memory_settings").insert({discord_id:m.user,...patch}).select("discord_id").single();
   if(!result.error&&result.data)return ok({ok:true});
  }
  return fail("MEMORY_CHANGED",409);
 }
 const q=p as Exclude<Input,{op:"memory_get"|"memory_set"|"memory_add"}>;
 if(q.op==="list"){
  const {data,error}=await db.from("discord_plans").select("id,owner_id,member_ids,title,private_chat,updated_at")
   .eq("guild_id",q.guild).eq("active",true).or("owner_id.eq."+q.user+",member_ids.cs.{"+q.user+"}").order("updated_at",{ascending:false}).limit(30);
  if(error)throw error;return ok({plans:data??[]});
 }
 if(q.op==="create"){
  const {data,error}=await db.from("discord_plans").insert({guild_id:q.guild,owner_id:q.user,title:q.title,private_chat:q.privateChat}).select("*").single();
  if(error)throw error;return ok({plan:data});
 }
 for(let attempt=0;attempt<4;attempt++){
  const {data:plan,error}=await db.from("discord_plans").select("*").eq("id",q.id).eq("guild_id",q.guild).eq("active",true).maybeSingle();
  if(error)throw error;
  if(!plan||!planAccess(plan,q.user).member)return fail("PLAN_NOT_FOUND",404);
  if(q.op==="get")return ok({plan});
  if((q.op==="members"||q.op==="close")&&plan.owner_id!==q.user)return fail("OWNER_ONLY");
  let patch:Record<string,unknown>={};
  if(q.op==="members"){
   if(plan.private_chat)return fail("PRIVATE_PLAN");
   const members=new Set<string>(plan.member_ids);
   q.add.forEach(id=>members.add(id));q.remove.forEach(id=>members.delete(id));members.delete(plan.owner_id);
   if(members.size>100)return fail("TOO_MANY_MEMBERS",400);
   patch={member_ids:[...members]};
  }else if(q.op==="summary"){
   if(plan.revision!==q.revision)return fail("PLAN_CHANGED",409);
   patch={summary:q.summary};
  }else if(q.op==="leave"){
   if(plan.owner_id===q.user)return fail("OWNER_MUST_CLOSE");
   patch={member_ids:plan.member_ids.filter((x:string)=>x!==q.user)};
  }else if(q.op==="contribute"){
   patch={entries:[...plan.entries,{user:q.user,text:q.text,at:new Date().toISOString()}].slice(-200)};
  }else if(q.op==="close")patch={active:false};
  const {data:changed,error:writeError}=await db.from("discord_plans").update({...patch,revision:plan.revision+1,updated_at:new Date().toISOString()})
   .eq("id",q.id).eq("revision",plan.revision).select("*").maybeSingle();
  if(writeError)throw writeError;if(changed)return ok({plan:changed});
 }
 return fail("PLAN_CHANGED",409);
}
