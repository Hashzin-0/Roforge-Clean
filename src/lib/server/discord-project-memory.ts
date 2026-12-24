import { discordDb } from "./discord-bridge";
export async function recordProjectMemory(projectId:string,author:string,operations:unknown[]){
 const db=discordDb();
 for(let attempt=0;attempt<3;attempt++){
  const {data:row,error}=await db.from("discord_project_settings").select("*").eq("project_id",projectId).maybeSingle();
  if(error||row?.shared_memory===false)return;
  const entry={author,at:new Date().toISOString(),operations:JSON.stringify(operations).slice(0,4000)};
  const history=[...(row?.history??[]),entry].slice(-24);
  const result=row?await db.from("discord_project_settings").update({history,revision:row.revision+1})
   .eq("project_id",projectId).eq("revision",row.revision).eq("shared_memory",true).select("project_id").maybeSingle()
   :await db.from("discord_project_settings").insert({project_id:projectId,history}).select("project_id").single();
  if(!result.error&&result.data)return;
 }
}
export async function setProjectMemory(projectId:string,enabled:boolean){
 const db=discordDb();
 for(let attempt=0;attempt<4;attempt++){
  const {data:row,error}=await db.from("discord_project_settings").select("*").eq("project_id",projectId).maybeSingle();
  if(error)throw error;
  const patch={shared_memory:enabled,...(!enabled?{history:[]}:{}),revision:(row?.revision??0)+1};
  const r=row?await db.from("discord_project_settings").update(patch).eq("project_id",projectId).eq("revision",row.revision).select("project_id").maybeSingle()
   :await db.from("discord_project_settings").insert({project_id:projectId,...patch}).select("project_id").single();
  if(!r.error&&r.data)return;
 }
 throw new Error("PROJECT_MEMORY_CHANGED");
}
