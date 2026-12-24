import { z } from "zod";
import { NextRequest } from "next/server";
import { discordDb } from "./discord-bridge";
import { recordProjectMemory, setProjectMemory } from "./discord-project-memory";
import { engineOperations } from "./engine-api";
const snow=z.string().regex(/^\d{17,20}$/), id=z.string().uuid(), dim=z.enum(["2d","3d"]);
export const collaborationInput=z.discriminatedUnion("op",[
 z.object({op:z.literal("list"),user:snow}),
 z.object({op:z.literal("invite"),user:snow,target:snow,project:id}),
 z.object({op:z.literal("accept"),user:snow,invite:id}),
 z.object({op:z.literal("revoke"),user:snow,invite:id}),
 z.object({op:z.literal("share"),user:snow,target:snow,project:id}),
 z.object({op:z.literal("inspect"),user:snow,project:id}),
 z.object({op:z.literal("edit"),user:snow,project:id,dimension:dim,operations:z.array(z.record(z.string(),z.unknown())).min(1).max(100)}),
 z.object({op:z.literal("submit"),user:snow,proposal:id}),
 z.object({op:z.literal("decide"),user:snow,proposal:id,approve:z.boolean()}),
 z.object({op:z.literal("memory"),user:snow,project:id,enabled:z.boolean()})
]);
type Input=z.infer<typeof collaborationInput>;
export async function collaborationAction(request:NextRequest,p:Input){
 const db=discordDb(), ok=(body:unknown)=>({status:200,body}),fail=(error:string,status=403)=>({status,body:{error}});
 const account=async(discord:string)=>{
  const {data,error}=await db.from("discord_accounts").select("user_id").eq("discord_id",discord).maybeSingle();
  if(error)throw error;return data?.user_id as string|undefined;
 };
 const userId=await account(p.user);
 if(!userId)return fail("ACCOUNT_NOT_LINKED");
 const project=async(projectId:string)=>{
  const {data,error}=await db.from("ui_projects").select("id,owner_id,name,document_json,updated_at").eq("id",projectId).maybeSingle();
  if(error)throw error;return data;
 };
 const accepted=async(projectId:string)=>{
  const {data,error}=await db.from("discord_project_invites").select("id").eq("project_id",projectId).eq("recipient_user_id",userId).eq("recipient_discord_id",p.user).eq("status","accepted").maybeSingle();
  if(error)throw error;return !!data;
 };
 if(p.op==="list"){
  const [owned,inv]=await Promise.all([
   db.from("ui_projects").select("id,name,updated_at").eq("owner_id",userId).order("updated_at",{ascending:false}).limit(100),
   db.from("discord_project_invites").select("project_id,status,id").eq("recipient_user_id",userId).eq("recipient_discord_id",p.user).in("status",["pending","accepted"])
  ]);
  if(owned.error||inv.error)throw new Error("DATABASE_ERROR");
  return ok({owned:owned.data,shared:inv.data});
 }
 if(p.op==="accept"||p.op==="revoke"){
  const {data:invite,error}=await db.from("discord_project_invites").select("*").eq("id",p.invite).maybeSingle();
  if(error)throw error;if(!invite)return fail("INVITE_NOT_FOUND",404);
  if(p.op==="accept"){
   if(invite.recipient_discord_id!==p.user||invite.recipient_user_id!==userId||invite.status!=="pending"||Date.parse(invite.expires_at)<Date.now())return fail("INVALID_INVITE");
  }else{
   const pr=await project(invite.project_id);if(pr?.owner_id!==userId)return fail("OWNER_ONLY");
  }
  const r=await db.from("discord_project_invites").update({status:p.op==="accept"?"accepted":"revoked"}).eq("id",p.invite).eq("status",invite.status).select("id").maybeSingle();
  if(r.error)throw r.error;return r.data?ok({ok:true}):fail("INVITE_CHANGED",409);
 }
 if(p.op==="submit"){
  const {data:proposal,error}=await db.from("discord_project_proposals").select("*").eq("id",p.proposal).eq("author_id",p.user).eq("status","draft").maybeSingle();
  if(error)throw error;if(!proposal)return fail("PROPOSAL_NOT_FOUND",404);
  const pr=await project(proposal.project_id);if(!pr)return fail("PROJECT_NOT_FOUND",404);
  const owner=pr.owner_id===userId;
  if(!owner&&!await accepted(pr.id))return fail("COLLABORATOR_REVOKED");
  const {data:ownerAccount,error:ownerError}=await db.from("discord_accounts").select("discord_id").eq("user_id",pr.owner_id).maybeSingle();
  if(ownerError)throw ownerError;
  const {data:settings,error:settingsError}=await db.from("discord_account_settings").select("auto_approve").eq("user_id",pr.owner_id).maybeSingle();
  if(settingsError)throw settingsError;
  const needsOwner=!owner&&settings?.auto_approve===false;
  if(needsOwner&&!ownerAccount)return fail("OWNER_NOT_LINKED");
  const claim=await db.from("discord_project_proposals").update({status:needsOwner?"pending":"approved"}).eq("id",p.proposal).eq("status","draft").select("id").maybeSingle();
  if(claim.error)throw claim.error;if(!claim.data)return fail("PROPOSAL_CHANGED",409);
  if(needsOwner)return ok({pending:p.proposal,owner:ownerAccount?.discord_id,details:proposal.payload});
  try{
   const result=await apply(pr,proposal.payload);
   if(result.status!==200)await db.from("discord_project_proposals").update({status:"draft"}).eq("id",p.proposal);
   return result;
  }catch(error){await db.from("discord_project_proposals").update({status:"draft"}).eq("id",p.proposal);throw error;}
 }
 if(p.op==="decide"){
  const {data:proposal,error}=await db.from("discord_project_proposals").select("*").eq("id",p.proposal).eq("status","pending").maybeSingle();
  if(error)throw error;if(!proposal)return fail("PROPOSAL_NOT_FOUND",404);
  const pr=await project(proposal.project_id);if(pr?.owner_id!==userId)return fail("OWNER_ONLY");
  if(!p.approve){const r=await db.from("discord_project_proposals").update({status:"rejected"}).eq("id",p.proposal).eq("status","pending");if(r.error)throw r.error;return ok({ok:true});}
  // Recheck the contributor's access before applying a proposal.
  const {data:membership}=await db.from("discord_project_invites").select("id").eq("project_id",pr.id).eq("recipient_discord_id",proposal.author_id).eq("status","accepted").maybeSingle();
  if(!membership)return fail("COLLABORATOR_REVOKED");
  const claim=await db.from("discord_project_proposals").update({status:"approved"}).eq("id",p.proposal).eq("status","pending").select("id").maybeSingle();
  if(claim.error)throw claim.error;if(!claim.data)return fail("PROPOSAL_CHANGED",409);
  try{
   const r=await apply(pr,proposal.payload);
   if(r.status!==200)await db.from("discord_project_proposals").update({status:"pending"}).eq("id",p.proposal);
   return r;
  }catch(error){await db.from("discord_project_proposals").update({status:"pending"}).eq("id",p.proposal);throw error;}
 }
 const pr=await project(p.project);
 if(!pr)return fail("PROJECT_NOT_FOUND",404);
 const owner=pr.owner_id===userId;
 if(!owner&&!await accepted(pr.id))return fail("PROJECT_NOT_FOUND",404);
 if(p.op==="invite"){
  if(!owner)return fail("OWNER_ONLY");
  const target=await account(p.target);if(!target||target===userId)return fail("TARGET_NOT_LINKED");
  const {data,error}=await db.from("discord_project_invites").upsert({project_id:pr.id,recipient_discord_id:p.target,recipient_user_id:target,status:"pending",expires_at:new Date(Date.now()+604800000).toISOString()},{onConflict:"project_id,recipient_user_id"}).select("id").single();
  if(error)throw error;return ok({invite:data.id,target:p.target,project:pr.name});
 }
 if(p.op==="share"){
  if(!owner)return fail("OWNER_ONLY");
  if(JSON.stringify(pr.document_json).length>2000000)return fail("PROJECT_TOO_LARGE",400);
  return ok({target:p.target,project:{id:pr.id,name:pr.name,document:pr.document_json}});
 }
 if(p.op==="memory"){
  if(!owner)return fail("OWNER_ONLY");
  await setProjectMemory(pr.id,p.enabled);return ok({ok:true});
 }
 if(p.op==="inspect"){
  const {data:settings,error}=await db.from("discord_project_settings").select("shared_memory,history").eq("project_id",pr.id).maybeSingle();
  if(error)throw error;
  let remaining=150;
  const walk=(raw:unknown,depth=0):unknown=>{
   if(!raw||typeof raw!=="object"||remaining<=0||depth>24)return null;
   remaining--;const n=raw as Record<string,unknown>;
   return {id:n.id,name:n.name,className:n.className,children:Array.isArray(n.children)?n.children.map(c=>walk(c,depth+1)).filter(Boolean):[]};
  };
  const doc=pr.document_json as Record<string,unknown>;
  return ok({project:{id:pr.id,name:pr.name,document:{root:walk(doc.root)}},sharedMemory:settings?.shared_memory===false?[]:settings?.history??[]});
 }
 if(p.op==="edit"){
  const payload={dimension:p.dimension,operations:p.operations};
  const {data,error}=await db.from("discord_project_proposals").insert({project_id:pr.id,author_id:p.user,payload,status:"draft"}).select("id").single();
  if(error)throw error;return ok({confirmation:data.id});
 }
 return fail("INVALID_OPERATION");
 async function apply(projectRow:{id:string;owner_id:string;document_json:unknown;updated_at:string},payload:{dimension:"2d"|"3d";operations:unknown[]}){
  const req=new NextRequest(request.url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({document:projectRow.document_json,operations:payload.operations})});
  const response=await engineOperations(req,payload.dimension);
  const result=await response.json() as {data?:unknown};
  if(!response.ok||!result.data)return fail("INVALID_OPERATIONS",400);
  const r=await db.from("ui_projects").update({document_json:result.data}).eq("id",projectRow.id).eq("owner_id",projectRow.owner_id).eq("updated_at",projectRow.updated_at).select("id,updated_at").maybeSingle();
  if(r.error)throw r.error;if(!r.data)return fail("PROJECT_CHANGED",409);
  await recordProjectMemory(projectRow.id,p.user,payload.operations).catch(()=>{});
  return ok({ok:true,project:r.data});
 }
}
