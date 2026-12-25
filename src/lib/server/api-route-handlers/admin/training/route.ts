import {NextRequest,NextResponse} from "next/server";
import {adminClient,actorFrom,guard,jsonInput} from "@/lib/server/community-phase4-core";
import {staffRole,roleRank} from "@/lib/server/team-roles";
import {accountState,blocked} from "@/lib/server/security-access";
import {readTrainingRuns} from "@/lib/server/admin-panel-data";
import {discoverEngine,nativeDataset,smokeSource} from "@/lib/server/training-sources";
import {continuationSnapshot,trainingConfig} from "@/lib/server/training-config";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
async function authorize(req:NextRequest){
 const limit=guard(req);if(limit)return {response:limit};
 const db=adminClient();if(!db)return {response:reply({error:"Serviço indisponível"},503)};
 const actor=await actorFrom(req);if(!actor)return {response:reply({error:"Sessão necessária"},401)};
 try{
  const role=await staffRole(db,actor.id);
  if(!role||roleRank(role)<3||blocked(await accountState(db,actor.id)))return {response:reply({error:"Acesso negado"},403)};
  return {db,actor,role};
 }catch{return {response:reply({error:"Acesso indisponível"},503)}}
}
export async function GET(req:NextRequest){
 const auth=await authorize(req);if(!auth.db)return auth.response!;
 const view=req.nextUrl.searchParams.get("view");
 if(view==="sources"){
  const engine=req.nextUrl.searchParams.get("engine");
  if(engine!=="audio"&&engine!=="3d")return reply({error:"Motor inválido"},400);
  return reply({source:await discoverEngine(engine),automaticNative:nativeDataset(engine),smoke:smokeSource});
 }
 try{
  const runs=await readTrainingRuns(auth.db,auth.role);
  return runs?reply({runs}):reply({error:"Acesso negado"},403);
 }catch{return reply({error:"Fila indisponível. Aplique a migration."},503);}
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
 if(obj.action==="clone"){
  if(typeof obj.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(obj.id))return reply({error:"ID inválido"},400);
  const previous=await auth.db.from("training_runs").select("status,error,config,metrics,cycle").eq("id",obj.id).maybeSingle();
  if(previous.error)return reply({error:"Falha ao consultar execução"},503);
  const snapshot=previous.data&&continuationSnapshot(previous.data,obj.cycles);
  if(!snapshot)return reply({error:"A cópia exige um checkpoint no limite de ciclos e um novo limite maior, sem teste final realizado."},409);
  const {data,error}=await auth.db.from("training_runs").insert({...snapshot,created_by:auth.actor.id,metrics:{...snapshot.metrics,clonedFrom:obj.id}}).select("id").single();
  return error?reply({error:"Falha ao criar cópia"},503):reply({id:data.id},201);
 }
 if(obj.action==="resume"){
  if(typeof obj.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(obj.id))return reply({error:"ID inválido"},400);
  const previous=await auth.db.from("training_runs").select("status,error,config,metrics").eq("id",obj.id).maybeSingle();
  if(previous.error)return reply({error:"Falha ao consultar execução"},503);
  if(previous.data?.error?.startsWith("Teste independente"))return reply({error:"Crie uma execução com novo teste independente"},409);
  if(previous.data?.error?.startsWith("Limite de ciclos"))return reply({error:"Use Continuar em nova execução com um limite maior de ciclos. A execução e o checkpoint antigos não foram alterados."},409);
  if(previous.data?.config?.mode==="native"&&(previous.data.config.engine==="audio"||previous.data?.metrics?.trainingPolicy!=="native-validation-first-v2")){
   return reply({error:"O protocolo anterior não separava os conjuntos. Prepare novos dados de teste e crie outra execução."},409);
  }
  const {data,error}=await auth.db.from("training_runs").update({status:"queued",error:null,lease_id:null,lease_until:null,updated_at:new Date().toISOString()})
   .eq("id",obj.id).in("status",["stopped","failed"]).select("id,config,cycle").maybeSingle();
  if(error)return reply({error:"Falha ao retomar"},503);
  if(!data)return reply({error:"Execução não pode ser retomada"},409);
  return reply({ok:true});
 }
 if(obj.action!=="start")return reply({error:"Ação inválida"},400);
 const parsed=trainingConfig.safeParse(obj.config);
 if(!parsed.success)return reply({error:"Confira os campos do treinamento.",issues:parsed.error.issues.map(x=>({field:x.path.join(".")||"configuração",message:x.message}))},400);
 const config={...parsed.data}, source=await discoverEngine(config.engine);
 const metrics:Record<string,unknown>={engineRepo:source.repo,engineCandidate:source.live,engineDiscovery:source.discovery};
 if(config.mode==="native"){
  const dataset=nativeDataset(config.engine,config.dataset);
  if(!dataset)return reply({error:"Nenhum dataset nativo autorizado para este motor. Registre o repositório e o SHA no servidor."},409);
  config.dataset=dataset.repo;
  metrics.datasetRevision=dataset.revision;
  metrics.engineRevision=source.nativeRevision;
  metrics.trainingPolicy="native-validation-first-v2";
 }else if(!config.dataset||config.dataset===smokeSource.repo){
  config.dataset=smokeSource.repo;
  metrics.datasetRevision=smokeSource.revision;
  metrics.datasetPurpose="vector-infrastructure-smoke";
 }
 const {data,error}=await auth.db.from("training_runs").insert({created_by:auth.actor.id,config,metrics}).select("id").single();
 return error?reply({error:"Falha ao criar execução"},503):reply({id:data.id},201);
}
