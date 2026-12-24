import { NextRequest } from "next/server";
import { z } from "zod";
import { callTool } from "./mcp-server";
import { discordDb } from "./discord-bridge";
import { recordProjectMemory } from "./discord-project-memory";
import { liveIdentity } from "./mcp-live";

const uuid={type:"string",format:"uuid"};
const dimension={type:"string",enum:["2d","3d"]};
const text={type:"string"};
const object={type:"object",additionalProperties:true};
function tool(name:string,description:string,properties:Record<string,unknown>,required:string[]=[]){
  return {name,description,inputSchema:{type:"object",properties,required,additionalProperties:false}};
}
export const workspaceTools=[
  tool("workspace_projects","Listar projetos salvos da conta.",{offset:{type:"integer",minimum:0},limit:{type:"integer",minimum:1,maximum:100}}),
  tool("workspace_project_inspect","Consultar estrutura e IDs dos elementos para planejar edições.",{id:uuid},["id"]),
  tool("workspace_project_get","Ler documento de um projeto salvo.",{id:uuid},["id"]),
  tool("workspace_project_create","Criar e salvar interface 2D ou 3D.",{name:text,dimension,input:object},["name","dimension"]),
  tool("workspace_project_edit","Aplicar operações do motor e salvar no projeto. Consulte ui.schema no MCP para operações.",{id:uuid,dimension,operations:{type:"array",items:object},updatedAt:text},["id","dimension","operations"]),
  tool("workspace_project_test","Validar e testar estaticamente o projeto.",{id:uuid,dimension},["id","dimension"]),
  tool("workspace_project_export","Exportar projeto em JSON, Luau, RBXMX ou manifesto.",{id:uuid,dimension,format:{type:"string",enum:["json","luau","rbxmx","manifest"]},mode:{type:"string",enum:["static","scripted"]}},["id","dimension","format"]),
  tool("workspace_project_rename","Renomear projeto salvo.",{id:uuid,name:text,updatedAt:text},["id","name"]),
  tool("workspace_project_delete","Excluir projeto salvo permanentemente.",{id:uuid,updatedAt:text},["id"])
];
const id=z.string().uuid(),dim=z.enum(["2d","3d"]),name=z.string().trim().min(1).max(100);
const obj=z.record(z.string(),z.unknown());
const base={id,updatedAt:z.string().optional()};
const inputs:Record<string,z.ZodTypeAny>={
  workspace_projects:z.object({offset:z.number().int().min(0).max(100000).default(0),limit:z.number().int().min(1).max(100).default(50)}).strict(),
  workspace_project_get:z.object({id}).strict(),
  workspace_project_inspect:z.object({id}).strict(),
  workspace_project_create:z.object({name,dimension:dim,input:obj.optional()}).strict(),
  workspace_project_edit:z.object({...base,dimension:dim,operations:z.array(obj).min(1).max(100)}).strict(),
  workspace_project_test:z.object({id,dimension:dim}).strict(),
  workspace_project_export:z.object({id,dimension:dim,format:z.enum(["json","luau","rbxmx","manifest"]),mode:z.enum(["static","scripted"]).optional()}).strict(),
  workspace_project_rename:z.object({...base,name}).strict(),
  workspace_project_delete:z.object(base).strict()
};
const output=(value:unknown,failed=false)=>({content:[{type:"text",text:JSON.stringify(value)}],...(failed?{isError:true}:{})});
export async function workspaceTool(request:NextRequest,name:string,raw:unknown){
  const parsed=inputs[name]?.safeParse(raw);
  if(!parsed?.success)return output({error:"INVALID_INPUT"},true);
  const identity=await liveIdentity(request);
  if(!identity)return output({error:"AUTH_REQUIRED"},true);
  const {db,userId}=identity;
  const a=parsed.data as Record<string,unknown>;
  if(name==="workspace_projects"){
    const {data,error}=await db.from("ui_projects").select("id,name,updated_at").eq("owner_id",userId).order("updated_at",{ascending:false}).range(Number(a.offset),Number(a.offset)+Number(a.limit)-1);
    return output(error?{error:"DATABASE_ERROR"}:data,!!error);
  }
  const engine=async(capability:string,input:Record<string,unknown>)=>{
    const result=await callTool(request,"execute",{capability,input});
    try{return {value:JSON.parse(result.content[0].text) as Record<string,unknown>,failed:!!result.isError};}
    catch{
      const raw=result.content[0].text;
      if(!result.isError&&capability.startsWith("ui.export.")&&typeof input.format==="string")
        return {value:{format:input.format,content:raw},failed:false};
      return {value:{error:"INVALID_ENGINE_RESPONSE"},failed:true};
    }
  };
  if(name==="workspace_project_create"){
    const result=await engine("ui.create."+a.dimension,{...(a.input as Record<string,unknown>??{}),name:a.name});
    if(result.failed)return output(result.value,true);
    const {data,error}=await db.from("ui_projects").insert({owner_id:userId,name:a.name,document_json:result.value.data}).select("id,name,updated_at").single();
    return output(error?{error:"DATABASE_ERROR"}:data,!!error);
  }
  const {data:project,error}=await db.from("ui_projects").select("id,name,document_json,updated_at")
    .eq("id",a.id as string).eq("owner_id",userId).maybeSingle();
  if(error||!project)return output({error:"PROJECT_NOT_FOUND"},true);
  if(a.updatedAt&&a.updatedAt!==project.updated_at)return output({error:"PROJECT_CHANGED"},true);
  if(name==="workspace_project_inspect"){
    let remaining=150;
    const walk=(raw:unknown,depth=0):unknown=>{
      if(!raw||typeof raw!=="object"||remaining<=0||depth>24)return null;
      remaining--;
      const node=raw as Record<string,unknown>;
      return {id:node.id,className:node.className,name:node.name,
        children:Array.isArray(node.children)?node.children.slice(0,150).map(n=>walk(n,depth+1)).filter(Boolean):[]};
    };
    const doc=project.document_json as Record<string,unknown>;
    const {data:memory}=await discordDb().from("discord_project_settings").select("shared_memory,history").eq("project_id",project.id).maybeSingle();
    return output({id:project.id,name:project.name,updatedAt:project.updated_at,sharedMemory:memory?.shared_memory===false?[]:memory?.history??[],root:walk(doc.root),
      spatialParts:Array.isArray(doc.spatialParts)?doc.spatialParts.slice(0,50).map((part:unknown)=>{
        const p=part as Record<string,unknown>;
        return {id:p.id,name:p.name,nodes:Array.isArray(p.nodes)?p.nodes.map(n=>walk(n)).filter(Boolean):[]};
      }):[],truncated:remaining<=0});
  }
  if(name==="workspace_project_get"){
    if(JSON.stringify(project).length>700000)return output({error:"PROJECT_TOO_LARGE",id:project.id,name:project.name},true);
    return output(project);
  }
  if(name==="workspace_project_test"||name==="workspace_project_export"){
    const capability=(name==="workspace_project_test"?"ui.test.":"ui.export.")+a.dimension;
    const result=await engine(capability,{document:project.document_json,...(name==="workspace_project_export"?{format:a.format,...(a.mode?{mode:a.mode}:{})}:{})});
    return output(result.value,result.failed);
  }
  let query;
  if(name==="workspace_project_delete"){
    query=db.from("ui_projects").delete().eq("id",project.id).eq("owner_id",userId).eq("updated_at",project.updated_at);
  }else if(name==="workspace_project_rename"){
    query=db.from("ui_projects").update({name:a.name}).eq("id",project.id).eq("owner_id",userId).eq("updated_at",project.updated_at);
  }else if(name==="workspace_project_edit"){
    const result=await engine("ui.edit."+a.dimension,{document:project.document_json,operations:a.operations});
    if(result.failed)return output(result.value,true);
    query=db.from("ui_projects").update({document_json:result.value.data}).eq("id",project.id).eq("owner_id",userId).eq("updated_at",project.updated_at);
  }else return output({error:"UNKNOWN_TOOL"},true);
  const {data:changed,error:writeError}=await query.select("id,name,updated_at").maybeSingle();
  if(changed&&name==="workspace_project_edit")await recordProjectMemory(project.id,userId,a.operations as unknown[]).catch(()=>{});
  return output(writeError?{error:"DATABASE_ERROR"}:changed??{error:"PROJECT_CHANGED"},!!writeError||!changed);
}
