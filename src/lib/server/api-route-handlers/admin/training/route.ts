import {NextRequest,NextResponse} from "next/server";
import {adminClient,actorFrom,guard,jsonInput} from "@/lib/server/community-phase4-core";
import {staffRole,roleRank} from "@/lib/server/team-roles";
import {accountState,blocked} from "@/lib/server/security-access";
import {trainingConfig} from "@/lib/server/training-config";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
async function authorize(req:NextRequest){
 const limit=guard(req);if(limit)return {response:limit};
 const db=adminClient();if(!db)return {response:reply({error:"Serviço indisponível"},503)};
 const actor=await actorFrom(req);if(!actor)return {response:reply({error:"Sessão necessária"},401)};
 try{
  const role=await staffRole(db,actor.id);
  if(!role||roleRank(role)<3||blocked(await accountState(db,actor.id)))return {response:reply({error:"Acesso negado"},403)};
 }catch{return {response:reply({error:"Acesso indisponível"},503)}}
 return {db,actor};
}
export async function GET(req:NextRequest){
 const auth=await authorize(req);if(!auth.db)return auth.response!;
 const {data,error}=await auth.db.from("training_runs").select("id,config,status,cycle,metrics,hardware,error,created_at,updated_at").order("created_at",{ascending:false}).limit(30);
 return error?reply({error:"Fila indisponível. Aplique a migration."},503):reply({runs:data});
}
export async function POST(req:NextRequest){
 const auth=await authorize(req);if(!auth.db||!auth.actor)return auth.response!;
 const input=await jsonInput(req);if("error" in input)return input.error!;
 const body=input.value;
 if(!body||typeof body!=="object")return reply({error:"Entrada inválida"},400);
 const obj=body as Record<string,unknown>;
 if(obj.action==="stop"){
  if(typeof obj.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(obj.id))return reply({error:"ID inválido"},400);
  const {data,error}=await auth.db.from("training_runs").update({status:"stopping",updated_at:new Date().toISOString()}).eq("id",obj.id).eq("status","running").select("id").maybeSingle();
  if(error)return reply({error:"Falha ao parar"},503);
  if(!data){
   const q=await auth.db.from("training_runs").update({status:"stopped",updated_at:new Date().toISOString()}).eq("id",obj.id).eq("status","queued").select("id").maybeSingle();
   if(q.error||!q.data)return reply({error:"Execução não está ativa"},409);
  }
  return reply({ok:true});
 }
 if(obj.action==="resume"){
  if(typeof obj.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(obj.id))return reply({error:"ID inválido"},400);
  const previous=await auth.db.from("training_runs").select("status,error").eq("id",obj.id).maybeSingle();
  if(previous.error)return reply({error:"Falha ao consultar execução"},503);
  if(previous.data?.error?.startsWith("Teste independente"))return reply({error:"Crie uma execução com novo teste independente"},409);
  const {data,error}=await auth.db.from("training_runs").update({status:"queued",error:null,lease_id:null,lease_until:null,updated_at:new Date().toISOString()})
   .eq("id",obj.id).in("status",["stopped","failed"]).select("id,config,cycle").maybeSingle();
  if(error)return reply({error:"Falha ao retomar"},503);
  if(!data)return reply({error:"Execução não pode ser retomada"},409);
  return reply({ok:true});
 }
 const parsed=trainingConfig.safeParse(obj.config);
 if(obj.action!=="start"||!parsed.success)return reply({error:"Configuração inválida"},400);
 const {data,error}=await auth.db.from("training_runs").insert({created_by:auth.actor.id,config:parsed.data}).select("id").single();
 return error?reply({error:"Falha ao criar execução"},503):reply({id:data.id},201);
}
