import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { z } from "zod";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/supabase/config";
import { getAssetIndex } from "@/lib/resource-catalog";
import { UiApiOperationSchema, applyApiOperations } from "@/lib/ui/api-operations";
import { UiDocumentSchema } from "@/lib/ui/schema";

type Json = Record<string, unknown>;
type Reply = { content: Array<{ type: "text"; text: string }>; isError?: boolean };
type Db = SupabaseClient;
type Session = { id: string; owner_id: string; project_id: string | null; engine: "2d" | "3d"; selected_ids: string[]; is_focused: boolean; last_seen_at: string; last_focused_at: string };
type Task = { id: string; owner_id: string; session_id: string; project_id: string | null; run_at: string | null; request_id: string; kind: string; lane: "main" | "aux"; status: string; payload: Json; result_json: unknown; error_message: string | null; pause_requested: boolean; cancel_requested: boolean; created_at: string; updated_at: string };

export const LIVE_TOOL_NAMES = [
  "autentix", "get_active_session", "list_sessions", "select_session", "get_editor_state", "get_selection",
  "apply_changes", "multi_edit", "undo_changes", "save_project", "test_ui", "export_rbxmx",
  "multi_task", "btw", "schedule", "chedule", "get_task_status", "get_task_result", "pause_task", "resume_task", "cancel_task"
] as const;
const operation = z.array(UiApiOperationSchema).min(1).max(100);
const uuid = z.string().uuid();
const dimension = z.enum(["2d", "3d"]);
const taskSpec = z.object({
  kind: z.enum(["edit", "asset_search", "inspect", "save", "test"]),
  dimension: dimension.optional(),
  operations: operation.optional(),
  q: z.string().trim().min(1).max(80).optional(),
  document: UiDocumentSchema.optional()
}).strict();
const toolInputs: Record<string, z.ZodTypeAny> = {
  autentix: z.object({ mode: z.enum(["auto", "manual"]).default("auto"), session_id: uuid.optional() }).strict(),
  get_active_session: z.object({}).strict(),
  list_sessions: z.object({}).strict(),
  select_session: z.object({ session_id: uuid.nullable() }).strict(),
  get_editor_state: z.object({ session_id: uuid.optional(), include_document: z.boolean().default(false) }).strict(),
  get_selection: z.object({ session_id: uuid.optional() }).strict(),
  apply_changes: z.object({ session_id: uuid.optional(), operations: operation, dimension: dimension.optional() }).strict(),
  multi_edit: z.object({ session_id: uuid.optional(), operations: operation, dimension: dimension.optional() }).strict(),
  undo_changes: z.object({ session_id: uuid.optional() }).strict(),
  save_project: z.object({ session_id: uuid.optional() }).strict(),
  test_ui: z.object({ session_id: uuid.optional() }).strict(),
  export_rbxmx: z.object({ session_id: uuid.optional(), mode: z.enum(["static", "scripted"]).default("static") }).strict(),
  multi_task: z.object({ session_id: uuid.optional(), tasks: z.array(taskSpec).min(2).max(8) }).strict(),
  btw: z.object({ session_id: uuid.optional(), task: taskSpec }).strict(),
  schedule: z.object({ session_id: uuid.optional(), task: taskSpec, at: z.string().datetime({offset:true}) }).strict(),
  chedule: z.object({ session_id: uuid.optional(), task: taskSpec, at: z.string().datetime({offset:true}) }).strict(),
  get_task_status: z.object({ task_ids: z.array(uuid).min(1).max(20) }).strict(),
  get_task_result: z.object({ task_id: uuid }).strict(),
  pause_task: z.object({ task_id: uuid }).strict(),
  resume_task: z.object({ task_id: uuid, session_id: uuid.optional() }).strict(),
  cancel_task: z.object({ task_id: uuid }).strict()
};
const descriptions: Record<string,string> = {
  autentix: "Autenticar e vincular automaticamente a aba recente ou selecionar manualmente um editor. Requer OAuth Supabase; nunca solicita senhas ou tokens em texto.",
  get_active_session: "Consultar aba ativa (prioridade: pin manual, foco mais recente).",
  list_sessions: "Listar abas do Roforge conectadas e autorizadas.",
  select_session: "Fixar ou liberar uma aba; evita alterações no editor errado.",
  get_editor_state: "Consultar metadados do editor e, opcionalmente, último documento salvo (não necessariamente o estado visual atual).",
  get_selection: "Ler IDs selecionados no editor vinculado.",
  apply_changes: "Enfileirar edição atômica da hierarquia no editor aberto.",
  multi_edit: "Aplicar em lote até 100 alterações em várias camadas e hierarquias; atomicidade por lote.",
  undo_changes: "Solicitar undo ao editor ativo.",
  save_project: "Solicitar salvamento no Supabase no editor ativo.",
  test_ui: "Validação estática e simulação local; não equivale a teste no Roblox Studio.",
  export_rbxmx: "Exportar pacote RBXMX da sessão; resultados maiores devem ser exportados pelo navegador.",
  multi_task: "Enfileirar tarefas independentes no mesmo pedido; resultados consultáveis individualmente; não bloqueia o editor.",
  btw: "Abrir mini-requisição isolada (lane auxiliar) para pesquisar assets ou transformar documento separado, sem alterar a edição principal.",
  schedule: "Agendar tarefa persistente com hora ISO 8601, liberada pelo Supabase pg_cron (minuto), sem Vercel Cron.",
  chedule: "Alias de schedule; agenda pelo Supabase pg_cron, não pela Vercel.",
  get_task_status: "Consultar progresso de 1 a 20 tarefas; avança tarefas auxiliares sob demanda sem worker permanente.",
  get_task_result: "Recuperar entrega independente de uma tarefa concluída.",
  pause_task: "Pausar tarefas aguardando execução ou pedir pausa cooperativa na próxima etapa segura.",
  resume_task: "Retomar tarefa pausada, preservando identidade e payload.",
  cancel_task: "Cancelar tarefa em espera ou sinalizar cancelamento cooperativo de tarefa em execução."
};
export const liveToolDefinitions = LIVE_TOOL_NAMES.map(name => ({
  name, description: descriptions[name],
  inputSchema: name === "multi_edit" || name === "apply_changes"
    ? { type: "object", properties: { session_id: { type:"string",format:"uuid" }, dimension: { type:"string", enum:["2d","3d"] }, operations: { type:"array",minItems:1,maxItems:100,items:{type:"object"} } }, required:["operations"], additionalProperties:false }
    : name === "multi_task" ? { type:"object",properties:{ session_id:{type:"string",format:"uuid"},tasks:{type:"array",minItems:2,maxItems:8,items:{type:"object"}}},required:["tasks"],additionalProperties:false }
    : name === "btw" ? {type:"object",properties:{session_id:{type:"string",format:"uuid"},task:{type:"object"}},required:["task"],additionalProperties:false}
    : ["schedule","chedule"].includes(name) ? {type:"object",properties:{session_id:{type:"string",format:"uuid"},task:{type:"object"},at:{type:"string",format:"date-time"}},required:["task","at"],additionalProperties:false}
    : name === "autentix" ? {type:"object",properties:{mode:{type:"string",enum:["auto","manual"]},session_id:{type:"string",format:"uuid"}},additionalProperties:false}
    : name === "get_task_status" ? {type:"object",properties:{task_ids:{type:"array",items:{type:"string",format:"uuid"},minItems:1,maxItems:20}},required:["task_ids"],additionalProperties:false}
    : ["pause_task","resume_task","cancel_task","get_task_result"].includes(name) ? {type:"object",properties:{task_id:{type:"string",format:"uuid"},...(name==="resume_task"?{session_id:{type:"string",format:"uuid"}}:{})},required:["task_id"],additionalProperties:false}
    : name === "select_session" ? {type:"object",properties:{session_id:{type:["string","null"],format:"uuid"}},required:["session_id"],additionalProperties:false}
    : name==="get_active_session"||name==="list_sessions" ? {type:"object",properties:{},additionalProperties:false}
    : {type:"object",properties:{
      session_id:{type:"string",format:"uuid"},
      ...(name==="get_editor_state"?{include_document:{type:"boolean",default:false}}:{}),
      ...(name==="export_rbxmx"?{mode:{type:"string",enum:["static","scripted"],default:"static"}}:{})
    },additionalProperties:false}
}));

function reply(value: unknown, failed = false): Reply {
  const serialized = JSON.stringify(value);
  if (serialized.length > 740000) return { content: [{ type:"text",text:JSON.stringify({error:"RESULT_TOO_LARGE",message:"Documento ou resultado acima do limite MCP; use a exportação no editor."}) }],isError:true };
  return {content:[{type:"text",text:serialized}], ...(failed?{isError:true}:{})};
}
function err(message:string,code="INVALID_INPUT"){return reply({error:code,message},true);}
function dbForToken(jwt: string): Db {
  return createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{global:{headers:{Authorization:"Bearer "+jwt}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
export async function liveIdentity(request: NextRequest) {
  const jwt=(request.headers.get("authorization")??"").match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!jwt || jwt.split(".").length!==3) return null;
  const db=dbForToken(jwt);
  const {data,error}=await db.auth.getUser(jwt);
  if(error||!data.user) return null;
  return {db,userId:data.user.id};
}
async function validSessions(db:Db,userId:string):Promise<Session[]>{
  const activeSince=new Date(Date.now()-60000).toISOString();
  const {data,error}=await db.from("mcp_editor_sessions").select("*").eq("owner_id",userId).gte("last_seen_at",activeSince).order("last_focused_at",{ascending:false}).limit(30);
  if(error) throw error;
  return (data??[]) as Session[];
}
async function getSession(db:Db,userId:string,requested?:string):Promise<Session|null> {
  const list=await validSessions(db,userId);
  if(requested)return list.find(s=>s.id===requested)??null;
  const {data}=await db.from("mcp_session_pins").select("session_id").eq("user_id",userId).maybeSingle();
  return list.find(s=>s.id===data?.session_id)??list.find(s=>s.is_focused)??list[0]??null;
}
type AddTask={kind:Task["kind"];lane:"main"|"aux";payload:Json;run_at?:string};
async function addTasks(db:Db,userId:string,session:Session,items:AddTask[]) {
  const requestId=crypto.randomUUID();
  const insert=items.map(item=>({owner_id:userId,session_id:session.id,project_id:session.project_id,request_id:requestId,lane:item.lane,kind:item.kind,payload:item.kind==="edit"&&item.lane==="main"?{dimension:session.engine,...item.payload}:item.payload,status:item.run_at?"scheduled":"queued",run_at:item.run_at??null}));
  const {data,error}=await db.from("mcp_tasks").insert(insert).select("id,kind,lane,status,request_id");
  if(error)throw error;
  return {request_id:requestId,tasks:data??[],notice:"Cada tarefa possui ID e resultado independentes. Tarefas agendadas são liberadas pelo Supabase pg_cron. O trabalho main executa na aba conectada; tarefas aux avançam em consultas MCP."};
}
function taskFromSpec(spec:z.infer<typeof taskSpec>,lane:"main"|"aux"):AddTask{
  if(spec.kind==="edit"&&!spec.operations?.length)throw new Error("Tarefa edit exige operations.");
  if(spec.kind==="asset_search"&&!spec.q)throw new Error("Busca exige q.");
  if(lane==="aux"&&spec.kind==="edit"&&!spec.document)throw new Error("Mini editor isolado exige document (não modifica o editor principal).");
  if(spec.kind==="inspect"&&!spec.document)throw new Error("Inspeção isolada exige document.");
  if(lane==="main"&&spec.kind==="edit"&&spec.document)throw new Error("Edição do editor principal não aceita document externo; use btw para edição isolada.");
  return {kind:spec.kind,lane,payload:{...(spec.operations?{operations:spec.operations}:{}),...(spec.q?{q:spec.q}:{}),...(spec.document?{document:spec.document}:{}),...(spec.dimension?{dimension:spec.dimension}:{})}};
}
function compactTask(t:Task){return {id:t.id,request_id:t.request_id,kind:t.kind,lane:t.lane,status:t.status,run_at:t.run_at,created_at:t.created_at,updated_at:t.updated_at,error:t.error_message,pause_requested:t.pause_requested,cancel_requested:t.cancel_requested};}
async function advanceAux(db:Db,task:Task):Promise<void>{
  if(task.status!=="queued"||task.lane!=="aux")return;
  if(task.kind!=="asset_search"&&task.kind!=="edit"&&task.kind!=="inspect")return;
  const {data:claimed,error}=await db.from("mcp_tasks").update({status:"running",started_at:new Date().toISOString()}).eq("id",task.id).eq("status","queued").eq("pause_requested",false).eq("cancel_requested",false).select("id").maybeSingle();
  if(error||!claimed)return;
  try {
    let result:unknown;
    if(task.kind==="asset_search"){
      const q=String(task.payload.q??"").toLocaleLowerCase("pt-BR").trim();
      if(!q||q.length>80)throw new Error("Busca inválida.");
      const items=await getAssetIndex();
      result={query:q,results:items.filter(item=>[item.slug,item.title,item.description,item.author,...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(q)).slice(0,20).map(item=>({slug:item.slug,title:item.title,author:item.author,sourceUrl:item.sourceUrl,downloadUrl:item.downloadUrl,description:item.description})),source:"Roforge V4; apenas assets cadastrados, sem pesquisa externa."};
    } else if(task.kind==="edit"){
      const doc=UiDocumentSchema.parse(task.payload.document);
      const ops=operation.parse(task.payload.operations);
      const dim=dimension.parse(task.payload.dimension??(doc.spatial3d?"3d":"2d"));
      result={document:applyApiOperations(doc,ops,dim),operations_applied:ops.length,isolated:true};
    } else {
      const doc=UiDocumentSchema.parse(task.payload.document);
      result={name:doc.name,root:doc.root.name,children:doc.root.children.length,isolated:true};
    }
    const asText=JSON.stringify(result);
    if(asText.length>1750000)throw new Error("Resultado excede tamanho máximo. Divida em tarefas menores.");
    const {data:lateControl}=await db.from("mcp_tasks").select("pause_requested,cancel_requested").eq("id",task.id).single();
    const finalResult=lateControl?.pause_requested||lateControl?.cancel_requested
      ? {result,notice:"A tarefa auxiliar concluiu antes da interrupção cooperativa. O resultado foi preservado."} : result;
    await db.from("mcp_tasks").update({status:"completed",result_json:finalResult,completed_at:new Date().toISOString(),
      pause_requested:false,cancel_requested:false}).eq("id",task.id).eq("status","running");
  } catch(error) {
    await db.from("mcp_tasks").update({status:"failed",error_message:error instanceof Error?error.message.slice(0,1800):"Falha no trabalho auxiliar",completed_at:new Date().toISOString()}).eq("id",task.id).eq("status","running");
  }
}
async function loadTasks(db:Db,userId:string,ids:string[]) {
  const {data,error}=await db.from("mcp_tasks").select("*").eq("owner_id",userId).in("id",ids).limit(20);
  if(error)throw error;
  return (data??[]) as Task[];
}
export async function callLiveTool(request:NextRequest,name:string,raw:unknown):Promise<Reply> {
  const schema=toolInputs[name];
  if(!schema)return err("Ferramenta desconhecida.","UNKNOWN_TOOL");
  const parsed=schema.safeParse(raw);
  if(!parsed.success)return err(parsed.error.issues.map(i=>i.path.join(".")+": "+i.message).slice(0,8).join("; "));
  const identity=await liveIdentity(request);
  if(!identity)return err("Autentique o cliente MCP via OAuth do Supabase Auth. Use autentix após conectar.","AUTH_REQUIRED");
  const {db,userId}=identity;
  const a=parsed.data as Json;
  try {
    if(name==="list_sessions")return reply({sessions:await validSessions(db,userId)});
    if(name==="get_active_session"||name==="autentix"){
      const s=await getSession(db,userId,typeof a.session_id==="string"?a.session_id:undefined);
      if(name==="autentix"&&a.mode==="manual"&&!a.session_id)return reply({mode:"manual",sessions:await validSessions(db,userId),next:"Chame select_session com o id da aba desejada."});
      return reply({connected:true,session:s,mode:name==="autentix"?a.mode:"auto",next:s?"Sessão vinculada.":"Abra o editor autenticado e tente autentix no modo manual."});
    }
    if(name==="select_session"){
      const target=a.session_id===null?null:await getSession(db,userId,String(a.session_id));
      if(a.session_id!==null&&!target)return err("Sessão indisponível ou não pertence ao usuário.","SESSION_NOT_FOUND");
      const {error}=await db.from("mcp_session_pins").upsert({user_id:userId,session_id:target?.id??null},{onConflict:"user_id"});
      if(error)throw error;
      return reply({pinned:target?.id??null,automatic:!target});
    }
    if(name==="get_task_status"||name==="get_task_result"){
      const ids=name==="get_task_result"?[String(a.task_id)]:a.task_ids as string[];
      let tasks=await loadTasks(db,userId,ids);
      await Promise.all(tasks.filter(t=>t.lane==="aux"&&t.status==="queued").map(t=>advanceAux(db,t)));
      tasks=await loadTasks(db,userId,ids);
      if(name==="get_task_result"){
        const task=tasks[0];
        return task?reply({task:compactTask(task),...(task.status==="completed"?{result:task.result_json}:{})}):err("Tarefa inexistente.","TASK_NOT_FOUND");
      }
      return reply({tasks:tasks.map(compactTask)});
    }
    if(["pause_task","resume_task","cancel_task"].includes(name)){
      const id=String(a.task_id);
      const current=(await loadTasks(db,userId,[id]))[0];
      if(!current)return err("Tarefa não encontrada.","TASK_NOT_FOUND");
      if(["completed","failed","cancelled"].includes(current.status))return reply({task:compactTask(current),unchanged:true});
      if(name==="pause_task"&&current.status==="paused")return reply({task:compactTask(current),unchanged:true});
      if(name==="pause_task"){
        const update=["queued","scheduled"].includes(current.status)?{status:"paused"}:{pause_requested:true};
        const {error}=await db.from("mcp_tasks").update(update).eq("id",id).eq("status",current.status);
        if(error)throw error;
      }else if(name==="resume_task"){
        if(!["paused","queued","scheduled"].includes(current.status))
          return err("Tarefa em execução: aguarde a pausa cooperativa ou consulte get_task_status.","TASK_NOT_PAUSED");
        const online=await getSession(db,userId,typeof a.session_id==="string"?a.session_id:undefined);
        if(current.lane==="main"&&!online)return err("Abra o editor e o projeto original antes de retomar uma edição.","SESSION_OFFLINE");
        if(current.lane==="main"&&online?.project_id!==current.project_id)return err("A tarefa pertence a outro projeto. Abra o projeto original na aba antes de retomar.","PROJECT_MISMATCH");
        if(current.lane==="main"&&online?.id!==current.session_id&&!current.project_id)
          return err("Uma tarefa local não salva só pode ser retomada na aba original.","UNSAVED_SESSION");
        const nextStatus=current.status==="paused"
          ? current.run_at&&new Date(current.run_at).getTime()>Date.now()?"scheduled":"queued"
          : current.status;
        const moved=current.lane==="main"&&online&&online.id!==current.session_id;
        if(current.status!=="paused"&&!moved)return reply({task:compactTask(current),unchanged:true});
        const patch={status:nextStatus,pause_requested:false,cancel_requested:false,started_at:null,error_message:null,
          ...(current.lane==="main"&&online&&online.id!==current.session_id?{session_id:online.id}:{})};
        const {error}=await db.from("mcp_tasks").update(patch).eq("id",id).eq("status",current.status);
        if(error)throw error;
      }else{
        const update=current.status==="running"?{cancel_requested:true}:{status:"cancelled",completed_at:new Date().toISOString()};
        const {error}=await db.from("mcp_tasks").update(update).eq("id",id).eq("status",current.status);
        if(error)throw error;
      }
      return reply({task:compactTask((await loadTasks(db,userId,[id]))[0]),cooperative:current.status==="running"});
    }
    const s=await getSession(db,userId,typeof a.session_id==="string"?a.session_id:undefined);
    if(!s)return err("Nenhuma sessão online. Abra o editor ou selecione outra aba com autentix.","SESSION_OFFLINE");
    if(name==="get_selection")return reply({session_id:s.id,selected_ids:s.selected_ids});
    if(name==="get_editor_state"){
      if(!s.project_id)return reply({session:s,document:null,message:"Documento local não persistido; salve primeiro ou use multi_edit na aba ativa."});
      const {data,error}=await db.from("ui_projects").select("name,document_json,updated_at").eq("id",s.project_id).eq("owner_id",userId).single();
      if(error)throw error;
      return reply({session:s,project:{name:data.name,updated_at:data.updated_at,...(a.include_document?{document:data.document_json}:{})},note:"Estado persistido; alterações ainda não salvas podem diferir do editor."});
    }
    if(name==="apply_changes"||name==="multi_edit")return reply(await addTasks(db,userId,s,[{kind:"edit",lane:"main",payload:{operations:a.operations,dimension:a.dimension??s.engine}}]));
    if(name==="undo_changes")return reply(await addTasks(db,userId,s,[{kind:"undo",lane:"main",payload:{}}]));
    if(name==="save_project")return reply(await addTasks(db,userId,s,[{kind:"save",lane:"main",payload:{}}]));
    if(name==="test_ui")return reply(await addTasks(db,userId,s,[{kind:"test",lane:"main",payload:{}}]));
    if(name==="export_rbxmx")return reply(await addTasks(db,userId,s,[{kind:"export",lane:"main",payload:{mode:a.mode}}]));
    if(name==="multi_task"){
      const list=a.tasks as Array<z.infer<typeof taskSpec>>;
      return reply(await addTasks(db,userId,s,list.map(t=>taskFromSpec(t,t.kind==="asset_search"||t.kind==="inspect"||(t.kind==="edit"&&Boolean(t.document))?"aux":"main"))));
    }
    if(name==="btw"){
      const t=a.task as z.infer<typeof taskSpec>;
      if(!["asset_search","edit","inspect"].includes(t.kind))return err("BTW aceita asset_search, inspect ou edit isolado.");
      return reply(await addTasks(db,userId,s,[taskFromSpec(t,"aux")]));
    }
    if(name==="schedule"||name==="chedule"){
      const t=a.task as z.infer<typeof taskSpec>;
      const at=String(a.at);
      const when=new Date(at).getTime();
      if(!Number.isFinite(when)||when<Date.now()+5000||when>Date.now()+366*86400000)
        return err("A data precisa estar entre 5 segundos e 366 dias no futuro. O pg_cron libera tarefas a cada minuto.");
      const lane=t.kind==="asset_search"||t.kind==="inspect"||(t.kind==="edit"&&Boolean(t.document))?"aux":"main";
      if(lane==="aux"&&!["asset_search","edit","inspect"].includes(t.kind))return err("Tipo auxiliar não suportado.");
      return reply(await addTasks(db,userId,s,[{...taskFromSpec(t,lane),run_at:new Date(when).toISOString()}]));
    }
    return err("Ferramenta desconhecida.","UNKNOWN_TOOL");
  } catch(error){return err(error instanceof Error?error.message:"Falha de operação.","TASK_FAILED");}
}
