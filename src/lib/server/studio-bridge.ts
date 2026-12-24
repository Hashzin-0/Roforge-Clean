import { inboxTopic, studioLabel } from "./studio-inbox";
import { normalizeResponsiveDocument } from "@/lib/ui/responsive-engine";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { checkRateLimit } from "./rate-limit";
import { getRateLimitKey, readBoundedJson } from "./request-guard";
import { prepareStudioBind, prepareStudioBuild, prepareStudioPatch, StudioPatchOperationSchema, StudioSelectSchema, StudioEditSelectionSchema, StudioSelectionReportSchema } from "@/lib/studio/protocol";
import { UiDocumentSchema } from "@/lib/ui/schema";
import { liveIdentity } from "./mcp-live";
import { createDoomStudioDesign } from "./studio-doom-design";
import { studioRealtime } from "./studio-realtime";
import { DoomVaultError } from "./obsidian-doom";
import { assetUploadStatus, advanceStudioAssets, createRobloxAuthorizeUrl, disconnectRoblox, publishAsset, robloxAccountStatus, robloxPublicOrigin, PublishSchema, AssetError } from "./studio-assets";

type Json = Record<string,unknown>;
type AdminDb = SupabaseClient;
const noCache = {"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
function response(body:unknown,status=200){return NextResponse.json(body,{status,headers:noCache});}
function adminDb():AdminDb{
  const secret=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!secret)throw new Error("STUDIO_BRIDGE_UNCONFIGURED");
  return createClient(SUPABASE_URL,secret,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
type Identity={userId:string; db:AdminDb};
async function owner(request:NextRequest):Promise<Identity|null> {
  const auth=await liveIdentity(request);
  return auth?{userId:auth.userId,db:adminDb()}:null;
}
export const STUDIO_MCP_TOOLS=["studio_pair","studio_sessions","studio_doom_design","studio_live_projects","studio_live_get_project","studio_build","studio_live_build","studio_live_status","studio_live_stop","studio_multi_edit","studio_bind_asset","studio_command_status","studio_disconnect","studio_asset_connect","studio_asset_account","studio_asset_publish","studio_asset_status","studio_asset_disconnect","studio_multi_task","studio_pause_command","studio_resume_command","studio_cancel_command","studio_insert_asset","studio_get_selection","studio_select","studio_edit_selection"] as const;
const uuid=z.string().uuid();
const studioTask=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("build"),documentId:uuid,document:UiDocumentSchema,requestId:uuid.optional()}).strict(),
  z.object({kind:z.literal("patch"),documentId:uuid,operations:z.array(StudioPatchOperationSchema).min(1).max(100),requestId:uuid.optional()}).strict()
]);
const inputs:Record<string,z.ZodTypeAny>={
  studio_doom_design:z.object({dimension:z.enum(["2d","3d"])}).strict(),
  studio_pair:z.object({}).strict(),
  studio_sessions:z.object({}).strict(),
  studio_live_projects:z.object({}).strict(),
  studio_live_get_project:z.object({project_id:uuid}).strict(),
  studio_build:z.object({session_id:uuid,documentId:uuid,document:z.unknown(),requestId:uuid.optional()}).strict(),
  studio_live_build:z.object({session_id:uuid,documentId:uuid,projectId:uuid.optional(),document:z.unknown(),requestId:uuid.optional()}).strict(),
  studio_live_status:z.object({session_id:uuid}).strict(),
  studio_live_stop:z.object({session_id:uuid}).strict(),
  studio_multi_edit:z.object({session_id:uuid,documentId:uuid,operations:z.unknown(),requestId:uuid.optional()}).strict(),
  studio_bind_asset:z.object({session_id:uuid,documentId:uuid,nodeId:z.string(),property:z.string(),assetId:z.string(),partId:z.string().optional(),requestId:uuid.optional()}).strict(),
  studio_command_status:z.object({command_id:uuid}).strict(),
  studio_disconnect:z.object({session_id:uuid}).strict(),
  studio_asset_connect:z.object({}).strict(),
  studio_asset_account:z.object({}).strict(),
  studio_asset_status:z.object({upload_id:uuid}).strict(),
  studio_asset_disconnect:z.object({}).strict(),
  studio_get_selection:z.object({session_id:uuid}).strict(),
  studio_select:z.object({session_id:uuid}).extend(StudioSelectSchema.shape).strict(),
  studio_edit_selection:z.object({session_id:uuid}).extend(StudioEditSelectionSchema.shape).strict(),
  studio_multi_task:z.object({session_id:uuid,tasks:z.array(studioTask).min(2).max(8)}).strict(),
  studio_insert_asset:z.object({session_id:uuid,assetId:z.string().regex(/^[1-9]\d{0,19}$/),assetType:z.enum(["Model","Sound","Animation"]),target:z.enum(["Workspace","ReplicatedStorage","ServerStorage","SoundService"]),name:z.string().trim().min(1).max(100).optional(),requestId:uuid.optional()}).strict(),
  studio_pause_command:z.object({command_id:uuid}).strict(),
  studio_resume_command:z.object({command_id:uuid}).strict(),
  studio_cancel_command:z.object({command_id:uuid}).strict(),
  studio_asset_publish:PublishSchema.extend({base64:z.string().min(1).max(900_000).regex(/^[A-Za-z0-9+/]*={0,2}$/)})
};
const descriptions:Record<string,string>={
  studio_doom_design:"Criar documento de interface com a receita Dark Minimal FPS do Doom, obrigatoriamente lida pelo MCP do Obsidian. Retorna documento e referência; use studio_live_build para salvar e sincronizar.",
  studio_pair:"Gerar código de uso único, válido por cinco minutos, para conectar o plugin Roforge Studio à conta autenticada.",
  studio_sessions:"Listar sessões conectadas do Roforge Studio sem expor tokens.",
  studio_live_projects:"Listar projetos salvos para a LLM escolher qual sincronizar com o Studio.",
  studio_live_get_project:"Carregar o documento completo de um projeto próprio para continuar no modo Live.",
  studio_build:"Construir documento 2D/3D diretamente no Roblox Studio; substitui somente o documento gerenciado pelo mesmo documentId.",
  studio_live_status:"Consultar o projeto Roforge vinculado e a revisao de sincronizacao da sessao Studio.",
  studio_live_stop:"Desativar a sincronizacao bidirecional sem excluir o projeto ou a interface no Studio.",
  studio_live_build:"Construção direta sincronizável, em sessão Studio já pareada.",
  studio_multi_edit:"Enfileirar lote de até 100 alterações em instâncias Roforge existentes no Studio.",
  studio_bind_asset:"Vincular Asset ID Roblox já publicado e autorizado a ImageLabel, Animation, Sound, VideoFrame etc.",
  studio_command_status:"Consultar confirmação de um comando executado no Studio.",
  studio_disconnect:"Revogar a sessão do plugin Studio.",
  studio_asset_connect:"Gerar link OAuth Roblox para autorizar uploads privados na conta do próprio usuário.",
  studio_asset_account:"Verificar vínculo OAuth Roblox sem expor tokens.",
  studio_asset_publish:"Publicar imagem, áudio, vídeo, modelo ou animação no Open Cloud e registrar vínculos automáticos para o Studio. Base64 até 900 mil caracteres; use REST multipart para arquivos maiores.",
  studio_asset_status:"Consultar processamento/moderação de upload e enfileirar a vinculação de Asset ID quando pronto.",
  studio_asset_disconnect:"Revogar a autorização Roblox e apagar credenciais armazenadas.",
  studio_multi_task:"Enfileirar 2 a 8 builds/patches independentes na mesma sessão Studio; execução serializada, status separado.",
  studio_pause_command:"Pausar comando ainda em fila sem afetar comandos irmãos.",
  studio_resume_command:"Retomar comando pausado na mesma sessão.",
  studio_cancel_command:"Cancelar comando ainda em fila; execução já iniciada não é interrompível.",
  studio_insert_asset:"Criar Sound ou Animation usando Asset ID publicado; n\u00e3o carrega modelos remotos.",
  studio_get_selection:"Inspecionar metadados da seleção atual no Roblox Studio, incluindo objetos não gerenciados; indica snapshot desatualizado.",
  studio_select:"Selecionar de 1 a 50 instâncias gerenciadas pelo Roforge, identificadas por documentId, nodeId e partId opcional.",
  studio_edit_selection:"Modificar propriedades visuais/ físicas da seleção corrente no Studio, sem scripts e com revisão obrigatória. Objetos externos exigem liberação local explícita."
};
export const studioToolDefinitions=STUDIO_MCP_TOOLS.map(name=>({name,description:descriptions[name],
  inputSchema:{type:"object",properties:
    name==="studio_doom_design"?{dimension:{type:"string",enum:["2d","3d"]}}:
    ["studio_pair","studio_sessions","studio_live_projects","studio_asset_connect","studio_asset_account","studio_asset_disconnect"].includes(name)?{}:
    name==="studio_live_get_project"?{project_id:{type:"string",format:"uuid"}}:
    name==="studio_asset_status"?{upload_id:{type:"string",format:"uuid"}}:
    ["studio_pause_command","studio_resume_command","studio_cancel_command"].includes(name)?{command_id:{type:"string",format:"uuid"}}:
    name==="studio_multi_task"?{session_id:{type:"string",format:"uuid"},tasks:{type:"array",minItems:2,maxItems:8,items:{type:"object"}}}:
    name==="studio_insert_asset"?{session_id:{type:"string",format:"uuid"},assetId:{type:"string"},assetType:{type:"string",enum:["Model","Sound","Animation"]},target:{type:"string",enum:["Workspace","ReplicatedStorage","ServerStorage","SoundService"]},name:{type:"string"},requestId:{type:"string",format:"uuid"}}:
    ["studio_get_selection","studio_live_status","studio_live_stop"].includes(name)?{session_id:{type:"string",format:"uuid"}}:
    name==="studio_select"?{session_id:{type:"string",format:"uuid"},targets:{type:"array",minItems:1,maxItems:50,items:{type:"object",properties:{documentId:{type:"string",format:"uuid"},nodeId:{type:"string"},partId:{type:"string"}},required:["documentId","nodeId"],additionalProperties:false}},requestId:{type:"string",format:"uuid"}}:
    name==="studio_edit_selection"?{session_id:{type:"string",format:"uuid"},revision:{type:"string",format:"uuid"},changes:{type:"array",minItems:1,maxItems:20,items:{type:"object",properties:{property:{type:"string"},value:{}},required:["property","value"],additionalProperties:false}},requestId:{type:"string",format:"uuid"}}:
    name==="studio_asset_publish"?{asset_type:{type:"string",enum:["Image","Audio","Video","Animation","Model"]},mime_type:{type:"string"},filename:{type:"string"},name:{type:"string"},description:{type:"string"},base64:{type:"string"},bindings:{type:"array",items:{type:"object"}}}:
    name==="studio_command_status"?{command_id:{type:"string",format:"uuid"}}:
    name==="studio_disconnect"?{session_id:{type:"string",format:"uuid"}}:
    name==="studio_bind_asset"?{session_id:{type:"string",format:"uuid"},documentId:{type:"string",format:"uuid"},nodeId:{type:"string"},property:{type:"string"},assetId:{type:"string"},partId:{type:"string"},requestId:{type:"string",format:"uuid"}}:
    name==="studio_multi_edit"?{session_id:{type:"string",format:"uuid"},documentId:{type:"string",format:"uuid"},operations:{type:"array",minItems:1,maxItems:100,items:{type:"object"}},requestId:{type:"string",format:"uuid"}}:
    name==="studio_live_build"?{session_id:{type:"string",format:"uuid"},documentId:{type:"string",format:"uuid"},projectId:{type:"string",format:"uuid"},document:{type:"object"},requestId:{type:"string",format:"uuid"}}:
    {session_id:{type:"string",format:"uuid"},documentId:{type:"string",format:"uuid"},document:{type:"object"},requestId:{type:"string",format:"uuid"}},
    required:name==="studio_doom_design"?["dimension"]:["studio_pair","studio_sessions","studio_live_projects","studio_asset_connect","studio_asset_account","studio_asset_disconnect"].includes(name)?[]:name==="studio_asset_status"?["upload_id"]:
    ["studio_pause_command","studio_resume_command","studio_cancel_command"].includes(name)?["command_id"]:
    name==="studio_live_get_project"?["project_id"]:name==="studio_multi_task"?["session_id","tasks"]:name==="studio_insert_asset"?["session_id","assetId","assetType","target"]:name==="studio_get_selection"||name==="studio_live_status"||name==="studio_live_stop"?["session_id"]:name==="studio_select"?["session_id","targets"]:name==="studio_edit_selection"?["session_id","revision","changes"]:name==="studio_asset_publish"?["asset_type","mime_type","filename","name","base64"]:name==="studio_command_status"?["command_id"]:name==="studio_disconnect"?["session_id"]:name==="studio_bind_asset"?["session_id","documentId","nodeId","property","assetId"]:name==="studio_multi_edit"?["session_id","documentId","operations"]:["session_id","documentId","document"],
    additionalProperties:false}}));
function toolResult(body:unknown,failed=false){
  const value=JSON.stringify(body);
  return {content:[{type:"text" as const,text:value}],structuredContent:body as Json,...(failed?{isError:true}:{})};
}
async function ownedSession(db:AdminDb,userId:string,id:string){
  const {data,error}=await db.from("studio_sessions").select("id,owner_id,enabled,last_seen_at,studio_name,project_id,last_sync_revision").eq("id",id).eq("owner_id",userId).eq("enabled",true).maybeSingle();
  if(error)throw error;
  return data;
}
export async function callStudioTool(request:NextRequest,name:string,raw:unknown){
  try{
    const parsed=inputs[name]?.safeParse(raw);
    if(!parsed?.success)return toolResult({error:"INVALID_INPUT",issues:parsed?.error.issues.slice(0,6).map(i=>i.path.join(".")+": "+i.message)},true);
    const identity=await owner(request);
    if(!identity)return toolResult({error:"AUTH_REQUIRED"},true);
    const {db,userId}=identity,a=parsed.data as Json;
    if(name==="studio_doom_design")return toolResult(await createDoomStudioDesign(a.dimension as "2d"|"3d"));
    if(name==="studio_asset_connect"){
      if(!checkRateLimit("studio-oauth:"+userId,5,60000).allowed)return toolResult({error:"RATE_LIMITED"},true);
      return toolResult({authorization_url:await createRobloxAuthorizeUrl(db,userId),expires_in_seconds:600});
    }
    if(name==="studio_asset_account")return toolResult(await robloxAccountStatus(db,userId));
    if(name==="studio_asset_disconnect")return toolResult(await disconnectRoblox(db,userId));
    if(name==="studio_asset_status")return toolResult(await assetUploadStatus(db,userId,String(a.upload_id)));
    if(name==="studio_asset_publish"){
      if(!checkRateLimit("studio-publish:"+userId,5,60000).allowed)return toolResult({error:"RATE_LIMITED"},true);
      const {base64,...metadata}=a;
      const bytes=Buffer.from(String(base64),"base64");
      if(bytes.toString("base64")!==base64)return toolResult({error:"INVALID_BASE64"},true);
      return toolResult(await publishAsset(db,userId,PublishSchema.parse(metadata),bytes));
    }
    if(name==="studio_pair"){
      const code=randomBytes(6).toString("hex").toUpperCase();
      const {error}=await db.from("studio_pair_codes").insert({code_hash:hash(code),owner_id:userId,expires_at:new Date(Date.now()+300_000).toISOString()});
      if(error)throw error;
      return toolResult({code,expires_in_seconds:300,next:"Cole o código na janela do plugin Roforge Studio. Nunca compartilhe o token de sessão."});
    }
    if(name==="studio_sessions"){
      const {data,error}=await db.from("studio_sessions").select("id,studio_name,enabled,last_seen_at,created_at,project_id,last_sync_revision").eq("owner_id",userId).order("last_seen_at",{ascending:false}).limit(30);
      if(error)throw error;return toolResult({sessions:data});
    }
    if(name==="studio_live_get_project"){
      const {data,error}=await db.from("ui_projects").select("id,name,updated_at,document_json,live_revision,live_session_id,live_origin")
        .eq("id",a.project_id).eq("owner_id",userId).maybeSingle();
      if(error)throw error;
      if(!data)return toolResult({error:"PROJECT_NOT_FOUND"},true);
      return toolResult({project:data});
    }
    if(name==="studio_live_projects"){
      const {data,error}=await db.from("ui_projects").select("id,name,updated_at,live_revision,live_origin,live_session_id,last_live_at")
        .eq("owner_id",userId).order("updated_at",{ascending:false}).limit(100);
      if(error)throw error;
      return toolResult({projects:data??[],note:"Use o mesmo id como documentId e projectId em studio_live_build."});
    }
    if(["studio_pause_command","studio_resume_command","studio_cancel_command"].includes(name)){
      const id=String(a.command_id);
      const {data:command,error:lookup}=await db.from("studio_commands").select("id,status").eq("id",id).eq("owner_id",userId).maybeSingle();
      if(lookup)throw lookup;
      if(!command)return toolResult({error:"COMMAND_NOT_FOUND"},true);
      if(command.status==="running")return toolResult({error:"RUNNING_NOT_INTERRUPTIBLE",message:"Esta operação já começou. Aguarde o ACK; não afeta tarefas irmãs."},true);
      const next=name==="studio_pause_command"?"paused":name==="studio_resume_command"?"queued":"cancelled";
      const valid=name==="studio_pause_command"?command.status==="queued":
        name==="studio_resume_command"?command.status==="paused":["queued","paused"].includes(command.status);
      if(!valid)return toolResult({error:"INVALID_STATUS",status:command.status},true);
      const {data:updated,error}=await db.from("studio_commands").update({
        status:next,...(next==="cancelled"?{completed_at:new Date().toISOString()}:{})
      }).eq("id",id).eq("owner_id",userId).eq("status",command.status).select("id,status").maybeSingle();
      if(error)throw error;
      return updated?toolResult({command:updated}):toolResult({error:"COMMAND_CHANGED"},true);
    }
    if(name==="studio_command_status"){
      const {data,error}=await db.from("studio_commands").select("id,kind,status,result_json,error_message,created_at,completed_at").eq("id",a.command_id).eq("owner_id",userId).maybeSingle();
      if(error)throw error;return data?toolResult({command:data}):toolResult({error:"NOT_FOUND"},true);
    }
    if(name==="studio_disconnect"){
      const {data:session,error:lookupError}=await db.from("studio_sessions").select("id,project_id").eq("id",a.session_id).eq("owner_id",userId).maybeSingle();
      if(lookupError)throw lookupError;
      if(!session)return toolResult({error:"NOT_FOUND"},true);
      if(session.project_id){
        const {error:liveError}=await db.rpc("end_studio_live",{p_owner_id:userId,p_session_id:session.id});
        if(liveError)throw liveError;
      }
      const {data,error}=await db.from("studio_sessions").update({enabled:false,project_id:null}).eq("id",a.session_id).eq("owner_id",userId).select("id").maybeSingle();
      if(error)throw error;return data?toolResult({disconnected:true,session_id:data.id}):toolResult({error:"NOT_FOUND"},true);
    }
    const session=await ownedSession(db,userId,String(a.session_id));
    if(!session)return toolResult({error:"SESSION_NOT_FOUND"},true);
    if(name==="studio_live_status"){
      if(!session.project_id)return toolResult({live:false,session_id:session.id,project:null});
      const {data,error}=await db.from("ui_projects").select("id,name,live_revision,live_origin,last_live_at,updated_at")
        .eq("id",session.project_id).eq("owner_id",userId).maybeSingle();
      if(error)throw error;
      return toolResult({live:Boolean(data),session_id:session.id,project:data??null,
        studio_revision:session.last_sync_revision??0,studio_online:Date.now()-Date.parse(session.last_seen_at)<60_000});
    }
    if(name==="studio_live_stop"){
      const {data,error}=await db.rpc("end_studio_live",{p_owner_id:userId,p_session_id:session.id});
      if(error)throw error;
      return toolResult({live:false,session_id:session.id,project_id:data??null});
    }
    if(name==="studio_get_selection"){
      const {data,error}=await db.from("studio_selection_snapshots").select("revision,objects,truncated,updated_at")
        .eq("session_id",session.id).eq("owner_id",userId).maybeSingle();
      if(error)throw error;
      const stale=!data||Date.now()-Date.parse(data.updated_at)>30_000;
      return toolResult({session_id:session.id,revision:data?.revision??null,
        objects:data?.objects??[],truncated:data?.truncated??false,updated_at:data?.updated_at??null,
        stale,studio_online:Date.now()-Date.parse(session.last_seen_at)<60_000});
    }
    if(name==="studio_select"||name==="studio_edit_selection"){
      if(name==="studio_edit_selection"){
        const {data:selection,error:selectionError}=await db.from("studio_selection_snapshots")
          .select("revision,updated_at").eq("session_id",session.id).eq("owner_id",userId).maybeSingle();
        if(selectionError)throw selectionError;
        if(!selection||selection.revision!==a.revision||Date.now()-Date.parse(selection.updated_at)>30_000)
          return toolResult({error:"STALE_SELECTION",message:"Consulte studio_get_selection e repita com a revisão atual."},true);
      }
      const payload=name==="studio_select"?StudioSelectSchema.parse({targets:a.targets,requestId:a.requestId}):
        StudioEditSelectionSchema.parse({revision:a.revision,changes:a.changes,requestId:a.requestId});
      const requestId=typeof a.requestId==="string"?a.requestId:randomUUID();
      const {data,error}=await db.from("studio_commands").insert({
        owner_id:userId,session_id:session.id,request_id:requestId,
        kind:name==="studio_select"?"select":"edit_selection",payload
      }).select("id,kind,status,request_id").maybeSingle();
      if(error?.code==="23505"){
        const {data:existing}=await db.from("studio_commands").select("id,kind,status,request_id")
          .eq("owner_id",userId).eq("request_id",requestId).maybeSingle();
        if(existing)return toolResult({command:existing,deduplicated:true});
      }
      if(error)throw error;
      return toolResult({command:data,queued:true});
    }
    if(name==="studio_insert_asset"){
      const assetType=String(a.assetType),target=String(a.target);
      if(assetType==="Model")return toolResult({error:"MODEL_REQUIRES_NATIVE_IMPORT",
        message:"Use studio_asset_publish com OAuth Roblox para publicar um arquivo autorizado. Insira o modelo pelo Importer ou inventário do Studio. A ponte não carrega modelos remotos por ID."},true);
      const allowed:Record<string,string[]>={Sound:["Workspace","ReplicatedStorage","SoundService"],Animation:["ReplicatedStorage","ServerStorage"]};
      if(!allowed[assetType]?.includes(target))return toolResult({error:"INVALID_DESTINATION"},true);
      const requestId=typeof a.requestId==="string"?a.requestId:randomUUID();
      const {data,error}=await db.from("studio_commands").insert({
        owner_id:userId,session_id:session.id,kind:"insert_asset",request_id:requestId,
        payload:{assetType,target,assetId:a.assetId,...(a.name?{name:a.name}:{})}
      }).select("id,kind,status,request_id").maybeSingle();
      if(error&&error.code==="23505"){
        const existing=await db.from("studio_commands").select("id,kind,status,request_id").eq("owner_id",userId).eq("request_id",requestId).maybeSingle();
        if(existing.data)return toolResult({command:existing.data,deduplicated:true});
      }
      if(error)throw error;
      return toolResult({command:data,queued:true});
    }
    if(name==="studio_multi_task"){
      const tasks=a.tasks as Array<z.infer<typeof studioTask>>;
      const rows=tasks.map(task=>({
        owner_id:userId,session_id:session.id,request_id:task.requestId??randomUUID(),kind:task.kind,
        payload:task.kind==="build"?prepareStudioBuild(task):prepareStudioPatch(task)
      }));
      if(new Set(rows.map(row=>row.request_id)).size!==rows.length)
        return toolResult({error:"DUPLICATE_REQUEST_ID"},true);
      const {data,error}=await db.from("studio_commands").insert(rows).select("id,kind,status,request_id");
      if(error)throw error;
      return toolResult({tasks:data,queued:true,session_id:session.id,execution:"serialized"});
    }
    let payload:Json;let kind:"build"|"patch";
    if(name==="studio_build"||name==="studio_live_build"){
      kind="build";payload=prepareStudioBuild({documentId:a.documentId,document:a.document,requestId:a.requestId});
      if(name==="studio_live_build"){
        const original=UiDocumentSchema.parse(a.document);
        const projectId=String(a.projectId??a.documentId);
        if(projectId!==String(a.documentId))return toolResult({error:"LIVE_ID_MISMATCH",message:"No modo Live, documentId e projectId devem ser o mesmo UUID para manter a identidade do projeto e da interface."},true);
        const {data:linked,error:linkError}=await db.rpc("start_studio_live",{
          p_owner_id:userId,p_session_id:session.id,p_project_id:projectId,p_document:original
        });
        if(linkError)throw linkError;
        const {data:verified,error:verifyError}=await db.from("studio_sessions")
          .select("project_id,last_sync_revision").eq("id",session.id).eq("owner_id",userId).single();
        if(verifyError||verified?.project_id!==projectId)return toolResult({error:"LIVE_LINK_NOT_PERSISTED"},true);
        session.project_id=projectId;
        session.last_sync_revision=Number(Array.isArray(linked)?linked[0]?.saved_revision:undefined)||1;
        payload.live=true;
        payload.liveDocument=original;
        payload.liveRevision=session.last_sync_revision;
      }
    }else if(name==="studio_multi_edit"){
      kind="patch";payload=prepareStudioPatch({documentId:a.documentId,operations:a.operations,requestId:a.requestId});
    }else if(name==="studio_bind_asset"){
      kind="patch";payload=prepareStudioBind({documentId:a.documentId,nodeId:a.nodeId,property:a.property,assetId:a.assetId,partId:a.partId,requestId:a.requestId});
    }else return toolResult({error:"UNKNOWN_TOOL"},true);
    const requestId=(a.requestId as string|undefined)??randomUUID();
    const {data,error}=await db.from("studio_commands").insert({owner_id:userId,session_id:session.id,kind,payload,request_id:requestId})
      .select("id,status,request_id").single();
    if(error){
      if(error.code==="23505"){
        const existing=await db.from("studio_commands").select("id,status,request_id").eq("owner_id",userId).eq("request_id",requestId).maybeSingle();
        if(existing.data)return toolResult({command:existing.data,deduplicated:true});
      }
      throw error;
    }
    return toolResult({command:data,queued:true,studio_online:Date.now()-Date.parse(session.last_seen_at)<60_000,
      ...(name==="studio_live_build"?{live:true,project_id:session.project_id,revision:session.last_sync_revision}:{}),
      note:"Comando persistido; confira studio_command_status. O Roblox Studio aberto executará o comando."});
  }catch(error){
    const message=error instanceof AssetError?error.message:error instanceof z.ZodError?error.issues.slice(0,6).map(i=>i.path.join(".")+": "+i.message).join("; "):
      error instanceof Error&&error.message==="STUDIO_BRIDGE_UNCONFIGURED"?"Bridge precisa de SUPABASE_SECRET_KEY.":
      error instanceof Error&&error.message.startsWith("Imagem")?error.message:"Não foi possível concluir operação do Studio.";
    return toolResult({error:error instanceof DoomVaultError?error.code:error instanceof AssetError?error.code:"STUDIO_OPERATION_FAILED",message},true);
  }
}
const redeem=z.object({action:z.literal("redeem"),code:z.string().regex(/^[0-9A-Fa-f]{12}$/),studio_name:z.string().trim().min(1).max(80)}).strict();
const acknowledge=z.object({action:z.literal("ack"),command_id:uuid,status:z.enum(["completed","failed"]),result:z.object({
  applied:z.number().int().min(0).max(100000).optional(),message:z.string().max(300).optional()
}).strict().optional()}).strict();
const pull=z.object({action:z.literal("pull"),live_document_loaded:z.boolean().optional()}).strict();
const liveSnapshot=z.object({action:z.literal("live_snapshot"),documentId:uuid,expected_revision:z.number().int().nonnegative(),document:UiDocumentSchema}).strict();
const liveSyncAck=z.object({action:z.literal("live_sync_ack"),documentId:uuid,revision:z.number().int().nonnegative()}).strict();
async function studioSession(db:AdminDb,request:NextRequest){
  const bearer=(request.headers.get("authorization")||"").match(/^Bearer ([A-Za-z0-9_-]{40,200})$/)?.[1];
  if(!bearer)return null;
  const {data}=await db.from("studio_sessions").select("id,owner_id,enabled,project_id,last_sync_revision,token_hash").eq("token_hash",hash(bearer)).eq("enabled",true).maybeSingle();
  return data??null;
}
export async function handleStudioBridge(request:NextRequest){
  const rate=checkRateLimit("studio-bridge:"+getRateLimitKey(request),60,60_000);
  if(!rate.allowed)return response({error:"RATE_LIMITED"},429);
  const input=await readBoundedJson(request,1500000);
  if(!input.ok)return input.response;
  const raw=input.data;
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return response({error:"INVALID_BODY"},400);
  const body=raw as Json;
  try{
    const db=adminDb();
    if(body.action==="connect_start"){
      const parsed=z.object({action:z.literal("connect_start"),studio_name:z.literal("Roblox Studio"),roblox_id:z.string().regex(/^[1-9]\d{0,19}$/).optional()}).strict().safeParse(body);
      if(!parsed.success)return response({error:"INVALID_INPUT"},400);
      const origin=robloxPublicOrigin();
      const secret=randomBytes(32).toString("base64url");
      const id=parsed.data.roblox_id;
      const {data,error}=await db.from("studio_connection_requests").insert({device_hash:hash(secret),studio_name:id ? studioLabel(id) : parsed.data.studio_name}).select("id,expires_at").single();
      if(error)throw error;
      if (id) {
        // No credentials or request identifiers in broadcasts. Focus also refreshes the inbox.
        await db.channel(inboxTopic(id)).httpSend("pending", {}, {timeout: 2000}).catch(() => undefined);
      }
      return response({request_id:data.id,device_secret:secret,realtime:studioRealtime("roforge-pair:"+hash(secret)),verification_uri:origin+"/studio/connect?request="+data.id,expires_at:data.expires_at,comparison_code:data.id.slice(0,8).toUpperCase()});
    }
    if(body.action==="connect_poll"){
      const parsed=z.object({action:z.literal("connect_poll"),request_id:uuid,device_secret:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).strict().safeParse(body);
      if(!parsed.success)return response({error:"INVALID_INPUT"},400);
      const {data,error}=await db.from("studio_connection_requests").select("session_id,expires_at").eq("id",parsed.data.request_id).eq("device_hash",hash(parsed.data.device_secret)).maybeSingle();
      if(error)throw error;
      if(!data||Date.parse(data.expires_at)<=Date.now())return response({error:"CONNECTION_EXPIRED"},410);
      return response({approved:Boolean(data.session_id)});
    }
    if(body.action==="redeem"){
      const parsed=redeem.safeParse(body);
      if(!parsed.success)return response({error:"INVALID_CODE"},400);
      const codeHash=hash(parsed.data.code.toUpperCase());
      const {data:code}=await db.from("studio_pair_codes").select("owner_id,expires_at,redeemed_at").eq("code_hash",codeHash).maybeSingle();
      if(!code||code.redeemed_at||Date.parse(code.expires_at)<=Date.now())return response({error:"CODE_EXPIRED_OR_INVALID"},403);
      const {data:claimed,error:claimError}=await db.from("studio_pair_codes").update({redeemed_at:new Date().toISOString()}).eq("code_hash",codeHash).is("redeemed_at",null)
        .gt("expires_at",new Date().toISOString()).select("owner_id").maybeSingle();
      if(claimError)throw claimError;
      if(!claimed)return response({error:"CODE_ALREADY_USED"},409);
      const token=randomBytes(32).toString("base64url");
      const {data:session,error}=await db.from("studio_sessions").insert({
        owner_id:claimed.owner_id,studio_name:parsed.data.studio_name,token_hash:hash(token)
      }).select("id").single();
      if(error)throw error;
      return response({session_id:session.id,token});
    }
    const session=await studioSession(db,request);
    if(!session)return response({error:"STUDIO_AUTH_REQUIRED"},401);
    if(body.action==="roblox_connect"){
      if(!z.object({action:z.literal("roblox_connect")}).strict().safeParse(body).success)
        return response({error:"INVALID_INPUT"},400);
      if(!checkRateLimit("studio-roblox-oauth:"+session.owner_id,5,60000).allowed)
        return response({error:"RATE_LIMITED"},429);
      const authorizationUrl=await createRobloxAuthorizeUrl(db,session.owner_id);
      const flowId=new URL(authorizationUrl).searchParams.get("state");
      if(!flowId)throw new Error("INVALID_OAUTH_STATE");
      return response({authorization_url:authorizationUrl,flow_id:flowId,realtime:studioRealtime("roforge-oauth:"+hash(flowId)),expires_in_seconds:600});
    }
    if(body.action==="roblox_oauth_status"){
      const parsed=z.object({action:z.literal("roblox_oauth_status"),flow_id:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).strict().safeParse(body);
      if(!parsed.success)return response({error:"INVALID_INPUT"},400);
      const {data,error}=await db.from("studio_roblox_oauth_states").select("completed_at,expires_at")
        .eq("owner_id",session.owner_id).eq("state_hash",hash(parsed.data.flow_id)).maybeSingle();
      if(error)throw error;
      if(!data)return response({error:"OAUTH_FLOW_NOT_FOUND"},404);
      return response({status:data.completed_at?"complete":Date.parse(data.expires_at)<=Date.now()?"expired":"pending"});
    }
    if(body.action==="account"){
      await db.from("studio_sessions").update({last_seen_at:new Date().toISOString()}).eq("id",session.id).eq("enabled",true);
      const {data,error}=await db.auth.admin.getUserById(session.owner_id);
      if(error||!data.user)return response({error:"ACCOUNT_LOOKUP_FAILED"},503);
      const roblox=await robloxAccountStatus(db,session.owner_id);
      return response({session_id:session.id,roforge_user_id:session.owner_id,realtime:studioRealtime("roforge-studio:"+session.token_hash),
        display_name:String(data.user.user_metadata?.full_name||data.user.user_metadata?.name||data.user.email||"Conta Roforge").slice(0,120),
        roblox_connected:roblox.connected,roblox_display_name:roblox.connected?roblox.roblox_display_name:null,
        roblox_username:roblox.connected?roblox.roblox_username:null});
    }
    if(body.action==="disconnect"){
      if(session.project_id){
        const {error}=await db.rpc("end_studio_live",{p_owner_id:session.owner_id,p_session_id:session.id});
        if(error)throw error;
      }
      const {error}=await db.from("studio_sessions").update({enabled:false}).eq("id",session.id).eq("owner_id",session.owner_id);
      if(error)throw error;
      return response({disconnected:true});
    }
    if(body.action==="selection"){
      const parsed=StudioSelectionReportSchema.safeParse(body);
      if(!parsed.success)return response({error:"INVALID_SELECTION"},400);
      const {data:current}=await db.from("studio_selection_snapshots")
        .select("revision").eq("session_id",session.id).maybeSingle();
      if(current?.revision===parsed.data.revision)return response({accepted:true,unchanged:true});
      const {error}=await db.from("studio_selection_snapshots").upsert({
        session_id:session.id,owner_id:session.owner_id,revision:parsed.data.revision,
        objects:parsed.data.objects,truncated:parsed.data.truncated,updated_at:new Date().toISOString()
      },{onConflict:"session_id"});
      if(error)throw error;
      return response({accepted:true});
    }
    if(body.action==="live_snapshot"){
      const parsed=liveSnapshot.safeParse(body);
      if(!parsed.success)return response({error:"INVALID_LIVE_DOCUMENT",issues:parsed.error.issues.slice(0,8).map(issue=>issue.path.join(".")+": "+issue.message)},400);
      if(!session.project_id||session.project_id!==parsed.data.documentId)return response({error:"LIVE_PROJECT_MISMATCH"},409);
      const {data:current,error:readError}=await db.from("ui_projects").select("live_revision")
        .eq("id",session.project_id).eq("owner_id",session.owner_id).maybeSingle();
      if(readError)throw readError;
      if(!current)return response({error:"LIVE_PROJECT_NOT_FOUND"},404);
      if(current.live_revision!==parsed.data.expected_revision)return response({error:"LIVE_REVISION_CONFLICT",live_revision:current.live_revision},409);
      const {data:updated,error:updateError}=await db.from("ui_projects").update({
        name:parsed.data.document.name,document_json:parsed.data.document,
        live_revision:current.live_revision+1,live_origin:"studio",live_session_id:session.id,last_live_at:new Date().toISOString()
      }).eq("id",session.project_id).eq("owner_id",session.owner_id).eq("live_revision",current.live_revision)
        .select("live_revision").maybeSingle();
      if(updateError)throw updateError;
      if(!updated)return response({error:"LIVE_REVISION_CONFLICT"},409);
      const {error:sessionError}=await db.from("studio_sessions").update({last_sync_revision:updated.live_revision})
        .eq("id",session.id).eq("project_id",session.project_id);
      if(sessionError)throw sessionError;
      return response({accepted:true,revision:updated.live_revision});
    }
    if(body.action==="live_sync_ack"){
      const parsed=liveSyncAck.safeParse(body);
      if(!parsed.success)return response({error:"INVALID_LIVE_ACK"},400);
      if(!session.project_id||session.project_id!==parsed.data.documentId)return response({error:"LIVE_PROJECT_MISMATCH"},409);
      const {data:project,error:projectError}=await db.from("ui_projects").select("live_revision")
        .eq("id",session.project_id).eq("owner_id",session.owner_id).maybeSingle();
      if(projectError)throw projectError;
      if(!project)return response({error:"LIVE_PROJECT_NOT_FOUND"},404);
      if(project.live_revision!==parsed.data.revision)return response({error:"LIVE_REVISION_MOVED",live_revision:project.live_revision},409);
      const {error}=await db.from("studio_sessions").update({last_sync_revision:parsed.data.revision})
        .eq("id",session.id).eq("project_id",session.project_id);
      if(error)throw error;
      return response({accepted:true,revision:parsed.data.revision});
    }
    if(body.action==="pull"){
      if(!pull.safeParse(body).success)return response({error:"INVALID_INPUT"},400);
      const now=new Date().toISOString();
      let assetsPending=false;
      try {assetsPending=await advanceStudioAssets(db,session.owner_id,session.id);} catch { assetsPending=true; }
      await db.from("studio_sessions").update({last_seen_at:now}).eq("id",session.id).eq("enabled",true);
      // Comandos interrompidos podem ser retomados; o plugin mantém recibos locais por ID.
      await db.from("studio_commands").update({status:"queued",started_at:null}).eq("session_id",session.id)
        .eq("status","running").lt("started_at",new Date(Date.now()-180_000).toISOString());
      const {data:items,error}=await db.from("studio_commands").select("id,kind,payload").eq("session_id",session.id)
        .eq("status","queued").order("created_at",{ascending:true}).limit(1);
      if(error)throw error;
      const candidate=items?.[0];if(!candidate){
        if(session.project_id){
          const {data:project,error:projectError}=await db.from("ui_projects")
            .select("id,name,document_json,live_revision,live_origin").eq("id",session.project_id)
            .eq("owner_id",session.owner_id).maybeSingle();
          if(projectError)throw projectError;
          if(project&&(!body.live_document_loaded||project.live_revision>Number(session.last_sync_revision??0)))return response({commands:[],live_sync:{
            documentId:project.id,name:project.name,document:normalizeResponsiveDocument(UiDocumentSchema.parse(project.document_json)),revision:project.live_revision,origin:project.live_origin
          }});
        }
        const {data:inflight,error:flightError}=await db.from("studio_commands").select("started_at").eq("session_id",session.id)
          .eq("status","running").order("started_at",{ascending:true}).limit(1).maybeSingle();
        if(flightError)throw flightError;
        const recoveryDelay=inflight?.started_at?Math.max(1000,Date.parse(inflight.started_at)+181_000-Date.now()):undefined;
        return response({commands:[],live_active:Boolean(session.project_id),
          retry_after_ms:assetsPending?Math.min(recoveryDelay??15000,15000):recoveryDelay});
      }
      const {data:claimed,error:lockError}=await db.from("studio_commands").update({status:"running",started_at:now})
        .eq("id",candidate.id).eq("status","queued").select("id").maybeSingle();
      if(lockError)throw lockError;
      return response({commands:claimed?[candidate]:[]});
    }
    if(body.action==="ack"){
      const parsed=acknowledge.safeParse(body);if(!parsed.success)return response({error:"INVALID_INPUT"},400);
      const {data,error}=await db.from("studio_commands").update({
        status:parsed.data.status,completed_at:new Date().toISOString(),result_json:parsed.data.result??{},
        error_message:parsed.data.status==="failed"?(parsed.data.result?.message??"Falha no plugin"):null
      }).eq("session_id",session.id).eq("id",parsed.data.command_id).eq("status","running").select("id,status").maybeSingle();
      if(error)throw error;
      if(!data){
        const previous=await db.from("studio_commands").select("id,status").eq("id",parsed.data.command_id).eq("session_id",session.id).maybeSingle();
        if(previous.data?.status===parsed.data.status)return response({acknowledged:true,deduplicated:true});
        return response({error:"COMMAND_NOT_RUNNING"},409);
      }
      return response({acknowledged:true});
    }
    return response({error:"UNKNOWN_ACTION"},400);
  }catch(error){
    return response({error:error instanceof Error&&error.message==="STUDIO_BRIDGE_UNCONFIGURED"?"STUDIO_BRIDGE_UNCONFIGURED":"STUDIO_INTERNAL_ERROR"},503);
  }
}
