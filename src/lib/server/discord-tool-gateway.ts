import { checkRateLimit } from "./rate-limit";
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { discordDb, digest } from "./discord-bridge";
import { openDiscordToken } from "./discord-delegation";
import { callTool, toolDefinitions } from "./mcp-server";
import { accountTools, accountTool } from "./discord-account-tools";
import { workspaceTools, workspaceTool } from "./discord-workspace";
import { liveIdentity } from "./mcp-live";

type Db = ReturnType<typeof discordDb>;
type Command = {action:"tools";discordId:string}
  | {action:"tool_prepare";discordId:string;name:string;args:Record<string,unknown>}
  | {action:"tool_confirm";discordId:string;code:string};
// All other tools require a separate Discord confirmation, including new tools.
const readOnly = new Set(["discover","describe","search","validate","execute","wishlist","list_sessions",
  "community_list","community_status","community_audit","community_comments","community_reviews","community_evidence",
  "community_rankings","community_profile","community_follows","community_notifications","community_watches",
  "community_threads","community_thread_detail","community_versions","community_version_download",
  "community_resource_search","community_relations","community_dependency_tree","community_suggestions",
  "community_collections","community_collection_detail","community_collection_for_resource","community_roadmap",
  "community_faq","community_showcases","community_showcase_detail","community_security_status",
  "community_security_cases","community_security_appeals","community_privacy_export","community_privacy_rights",
  "studio_sessions","studio_live_projects","studio_live_get_project","studio_command_status","studio_asset_account",
  "studio_asset_status","studio_get_selection","doom_vault_list","doom_vault_read","doom_vault_search","doom_vault_asset",
  "get_active_session","get_editor_state","get_selection","get_task_status","get_task_result",
  "account_profile","account_preferences","account_favorites","workspace_projects","workspace_project_inspect","workspace_project_get","workspace_project_test","workspace_project_export"]);
export async function discordTools(request:NextRequest,db:Db,p:Command) {
  const fail=(error:string,status=400)=>({status,body:{error}});
  if(!checkRateLimit("discord-tools:"+p.discordId,60,60000).allowed)return fail("RATE_LIMITED",429);
  const {data:account,error}=await db.from("discord_accounts")
    .select("user_id,delegated_token,token_expires_at").eq("discord_id",p.discordId).maybeSingle();
  if(error)throw error;
  if(!account)return fail("ACCOUNT_NOT_LINKED",403);
  if(!account.delegated_token||!account.token_expires_at||Date.parse(account.token_expires_at)<=Date.now()+30000)
    return fail("RENEW_ACCESS_IN_ROFORGE_PROFILE",403);
  const token=openDiscordToken(account.delegated_token,account.user_id);
  const internal=new NextRequest(request.url,{headers:{Authorization:"Bearer "+token}});
  const identity=await liveIdentity(internal);
  if(!identity||identity.userId!==account.user_id)return fail("RENEW_ACCESS_IN_ROFORGE_PROFILE",403);
  if(p.action==="tools")return {status:200,body:{tools:[...toolDefinitions,...workspaceTools,...accountTools]}};
  let name:string,args:Record<string,unknown>;
  if(p.action==="tool_confirm"){
    const {data:pending,error:deleteError}=await db.from("discord_tool_requests").delete()
      .eq("digest",digest(p.code)).eq("discord_id",p.discordId).gt("expires_at",new Date().toISOString())
      .select("tool_name,arguments").maybeSingle();
    if(deleteError)throw deleteError;
    if(!pending)return fail("CONFIRMATION_EXPIRED",400);
    name=pending.tool_name;args=pending.arguments;
  }else{
    name=p.name;args=p.args;
  }
  if(![...toolDefinitions,...workspaceTools,...accountTools].some(t=>t.name===name))return fail("UNKNOWN_TOOL");
  if(JSON.stringify(args).length>100000)return fail("ARGUMENTS_TOO_LARGE");
  if(p.action==="tool_prepare"&&!readOnly.has(name)){
    const code=randomBytes(24).toString("base64url");
    // Discard expired requests for this account.
    const cleanup=await db.from("discord_tool_requests").delete().lt("expires_at",new Date().toISOString());
    if(cleanup.error)throw cleanup.error;
    const inserted=await db.from("discord_tool_requests").insert({digest:digest(code),discord_id:p.discordId,
      tool_name:name,arguments:args,expires_at:new Date(Date.now()+120000).toISOString()});
    if(inserted.error)throw inserted.error;
    return {status:200,body:{confirmationRequired:true,code,name,expiresIn:120}};
  }
  const result=accountTools.some(t=>t.name===name) ? await accountTool(internal,name,args)
    : workspaceTools.some(t=>t.name===name) ? await workspaceTool(internal,name,args) : await callTool(internal,name,args);
  return {status:200,body:{result}};
}
