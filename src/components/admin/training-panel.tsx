"use client";
import {FloatingField} from "@/components/ui/floating-field";
import {useCallback,useEffect,useRef,useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {AdminSkeleton} from "@/components/admin/admin-skeleton";
import type {EngineSource} from "@/lib/server/training-sources";
import type {TrainingRun} from "@/lib/server/admin-panel-data";

const modeHelp={
 audio:"O áudio nativo está bloqueado até separar validação e teste final no refinador. O conjunto de fumaça testa apenas o adaptador.",
 "3d":"O treino nativo de 3D ajusta o estudante Shap-E e mede F-score contra malhas de referência. Não é o treino da expansão atual do motor.",
 features:"O modo vetorial treina um adaptador sobre pares de vetores; não altera os pesos do gerador."
};
const states:Record<string,string>={queued:"Na fila",running:"Em execução",stopping:"Parando",stopped:"Parada",completed:"Concluída",failed:"Falhou"};

const fields:Record<string,string>={dataset:"Dataset",output:"Repositório de saída",samples:"Amostras/passos",validationSamples:"Validação",testSamples:"Teste final",batch:"Lote",learningRate:"Taxa de aprendizado",cycles:"Ciclos",target:"Meta",mode:"Treinamento"};
type Setup={source:EngineSource;automaticNative:{repo:string;revision:string}|null;smoke:{repo:string;revision:string;train:number;validation:number;test:number}};
type Form={engine:"audio"|"3d";executor:"actions"|"local";mode:"features"|"native";dataset:string;output:string;samples:number;validationSamples:number;testSamples:number;batch:number;cycles:number;infinite:boolean;learningRate:number;target:number};
const defaults=(mode:Form["mode"])=>mode==="native"
 ? {samples:100,validationSamples:5,testSamples:5,batch:1,cycles:1,infinite:false,learningRate:.001,target:70}
 : {samples:96,validationSamples:24,testSamples:24,batch:16,cycles:1,infinite:false,learningRate:.02,target:95};

export function TrainingPanel({initialRuns}:{initialRuns:TrainingRun[]|null}){
 const [form,setForm]=useState<Form>({engine:"audio",executor:"actions",mode:"features",dataset:"",output:"TheSawX0/Roforge-Training-Checkpoints",...defaults("features")});
 const [setup,setSetup]=useState<Setup|null>(null);
 const sourceKey=useRef(0);
 const [runs,setRuns]=useState(initialRuns??[]);
 const [hasRuns,setHasRuns]=useState(initialRuns!==null);
 const [error,setError]=useState(initialRuns===null?"Não foi possível consultar a fila de treinamento.":"");
 const [refreshing,setRefreshing]=useState(false);
 const readInFlight=useRef(false);
 const [busy,setBusy]=useState(false);
 const request=useCallback(async(body?:unknown,query="",signal?:AbortSignal)=>{
  const {data:{session}}=await supabaseBrowser().auth.getSession();
  if(!session)throw new Error("Entre novamente.");
  const res=await fetch("/api/admin/training"+query,{signal,method:body?"POST":"GET",cache:"no-store",headers:{Authorization:"Bearer "+session.access_token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const json=await res.json().catch(()=>null) as ({error?:string;runs?:TrainingRun[];issues?:{field:string;message:string}[]}&Partial<Setup>)|null;
  if(!res.ok||!json)throw new Error(json?.issues?.map(i=>(fields[i.field]??i.field)+": "+i.message).join(" ")||json?.error||"Falha na requisição");return json;
 },[]);
 const refresh=useCallback(async(manual=false)=>{
  if(readInFlight.current)return;
  readInFlight.current=true;
  if(manual)setRefreshing(true);
  try{
   const data=await request();
   if(!Array.isArray(data.runs))throw new Error("Resposta inválida da fila.");
   setRuns(data.runs);setHasRuns(true);setError("");
  }catch(e){setError(e instanceof Error?e.message:"Falha ao consultar");}
  finally{readInFlight.current=false;if(manual)setRefreshing(false);}
 },[request]);
 useEffect(()=>{
  const period=runs.some(r=>["queued","running","stopping"].includes(r.status))?15000:45000;
  const check=()=>{if(document.visibilityState==="visible")void refresh();};
  const timer=window.setInterval(check,period);
  document.addEventListener("visibilitychange",check);
  return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",check);};
 },[refresh,runs]);
 useEffect(()=>{
  const abort=new AbortController(),key=++sourceKey.current;
  setSetup(null);
  const read=async()=>{
   if(document.visibilityState!=="visible")return;
   try{
    const data=await request(undefined,"?view=sources&engine="+form.engine,abort.signal);
    if(key===sourceKey.current&&data.source&&data.smoke)setSetup({source:data.source,automaticNative:data.automaticNative??null,smoke:data.smoke});
   }catch{if(key===sourceKey.current&&!abort.signal.aborted)setSetup(null);}
  };
  void read();
  const timer=window.setInterval(()=>void read(),60000);
  document.addEventListener("visibilitychange",read);
  return ()=>{abort.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",read);};
 },[form.engine,request]);
 async function submit(body:unknown){setBusy(true);try{await request(body);await refresh();}catch(e){setError(e instanceof Error?e.message:"Falha ao salvar");}finally{setBusy(false);}}
 const numberField=(key:"samples"|"validationSamples"|"testSamples"|"batch"|"cycles"|"learningRate"|"target",title:string,step:string,min:number,max:number)=><FloatingField label={title} type="number" required min={min} max={max} step={step} value={form[key]} disabled={(key==="cycles"&&form.infinite)||(form.mode==="native"&&(key==="batch"||((key==="samples"||key==="testSamples")&&form.engine==="audio")))} onChange={e=>setForm({...form,[key]:Number(e.target.value)})}/>;
 return <div className="admin-tab-content admin-training">
 <div className="admin-training-intro"><p>{form.mode==="native"?modeHelp["3d"]:form.engine==="audio"?modeHelp.audio:modeHelp.features}</p>
  <a href="https://github.com/Hashzin-0/Roforge-Clean/blob/main/docs/training.md" target="_blank" rel="noreferrer">Requisitos do dataset e do worker ↗</a>
 </div>
 <section className="admin-form" aria-label="Revisões do motor">
  <h2>Revisões do motor</h2>
  {setup?<><p>{setup.source.live?<><a href={`https://huggingface.co/${setup.source.repo}/discussions/${setup.source.live.ref.split("/").at(-1)}`} target="_blank" rel="noreferrer">PR acompanhada </a><code>{setup.source.live.revision.slice(0,12)}</code></>:setup.source.discovery==="unavailable"?"Hugging Face indisponível; volte a consultar mais tarde.":"Nenhuma PR aberta do mantenedor foi encontrada."}</p>
  <p>Revisão do executor nativo: <code>{setup.source.nativeRevision.slice(0,12)}</code>. Acompanhar não executa código da PR nem troca o código de jobs existentes.</p></>:<p>O painel consulta as PRs dos motores automaticamente.</p>}
 </section>
 <form className="admin-list" onSubmit={e=>{e.preventDefault();const {infinite,...config}=form;void submit({action:"start",config:{...config,cycles:infinite?null:config.cycles}});}}>
 <fieldset disabled={busy} className="admin-form admin-training-fields">
 <legend>Configuração</legend>
 <label>Executor<select aria-label="Executor" value={form.executor} onChange={e=>setForm({...form,executor:e.target.value as Form["executor"]})}><option value="actions">GitHub Actions (CPU)</option><option value="local">Worker próprio</option></select></label>
 <label>Motor<select aria-label="Motor" value={form.engine} onChange={e=>{
  const engine=e.target.value as Form["engine"],mode=engine==="audio"?"features":form.mode;
  setForm({...form,engine,mode,dataset:"",...defaults(mode)});
 }}><option value="audio">Áudio</option><option value="3d">3D</option></select></label>
 <label>Treinamento<select aria-label="Treinamento" value={form.mode} onChange={e=>{
  const mode=e.target.value as Form["mode"];
  setForm({...form,mode,dataset:"",...defaults(mode)});
 }}><option value="features">Adaptador vetorial</option><option value="native" disabled={form.engine==="audio"}>Motor nativo</option></select></label>
 <FloatingField label="Dataset no Hugging Face" placeholder={form.mode==="features"?(setup?.smoke.repo??"Automático · conjunto de fumaça"):(setup?.automaticNative?.repo??"Automático · registro do operador")} value={form.dataset} onChange={e=>setForm({...form,dataset:e.target.value.trim()})}/>
 <FloatingField label="Repositório de saída no Hugging Face" required placeholder="autor/repositorio" value={form.output} onChange={e=>setForm({...form,output:e.target.value.trim()})}/>
 {numberField("samples",form.mode==="native"&&form.engine==="3d"?"Passos de treino por ciclo":"Amostras por ciclo","1",1,1000000)}
 {form.mode==="native"&&numberField("validationSamples","Referências de validação","1",1,1000000)}
 {numberField("testSamples","Referências do teste final","1",1,1000000)}
 {numberField("batch","Teto do lote","1",1,50000)}
 {numberField("cycles","Ciclos","1",1,1000000)}
 {numberField("learningRate","Taxa de aprendizado","0.000001",0.000001,0.1)}
 {numberField("target","Meta da métrica (%)","0.01",0.01,100)}
 <label className="admin-inline"><input type="checkbox" checked={form.infinite} onChange={e=>setForm({...form,infinite:e.target.checked})}/> Sem limite de ciclos até atingir a meta</label>
 <p className="admin-training-note">{form.mode==="native"?form.executor==="actions"?"O worker do Actions lê roforge-training.json para localizar e conferir os dados de treino e referência.":"O worker próprio usa um registro local que aponta para os dados e a revisão do dataset.":"Use pares prediction/reference nos conjuntos de treino, validação e teste. O adaptador usa erro vetorial, não uma nota de fidelidade do motor."}</p>
 <div className="admin-actions"><button type="submit" aria-busy={busy}>Adicionar à fila</button></div></fieldset></form>
 {error&&<p className="admin-alert" role="alert">{error}</p>}
 <p className="admin-training-help">No GitHub Actions o worker usa CPU. A fila permanece mesmo com o painel fechado. Para iniciar o worker manualmente, abra Actions → Treinamento CPU → Run workflow.</p>
 <section className="admin-list">
  <div className="admin-section-heading"><h2>Execuções</h2><button type="button" disabled={busy||refreshing} aria-busy={refreshing} onClick={()=>void refresh(true)}>Atualizar</button></div>
  {refreshing&&!hasRuns&&<AdminSkeleton area="training"/>}
  {hasRuns&&runs.length===0&&<p>Nenhuma execução.</p>}
 {runs.map(r=><article className="admin-record" key={r.id}><div className="admin-record-head"><strong>{r.config.engine==="3d"?"3D":"Áudio"} · {r.config.mode==="native"?"Nativo":"Vetorial"}</strong><span>{states[r.status]??r.status}</span></div><p>{r.config.dataset} · Ciclo {r.cycle}{r.metrics.datasetPurpose==="vector-infrastructure-smoke"?" · Fumaça sintética":""}</p>
 {typeof r.metrics.engineRevision==="string"&&<p>Executor nativo: <code>{r.metrics.engineRevision.slice(0,12)}</code></p>}
 <p>Validação {typeof r.metrics.similarity==="number"?r.metrics.similarity.toFixed(4)+"%":"—"} · Dispositivo {String(r.hardware.device??"aguardando worker")}</p>
 {typeof r.metrics.testSimilarity==="number"&&<p>Teste final: {r.metrics.testSimilarity.toFixed(4)}%</p>}
 {r.error&&<p role="alert">{r.error}</p>}
 {r.status==="failed"&&r.error?.startsWith("Limite de ciclos")&&r.cycle<1000000&&<form className="admin-inline" onSubmit={e=>{
  e.preventDefault();
  void submit({action:"clone",id:r.id,cycles:Number(new FormData(e.currentTarget).get("cycles"))});
 }}><FloatingField label="Novo limite" name="cycles" type="number" min={r.cycle+1} max={1000000} step="1" defaultValue={r.cycle+1} required/><button type="submit" disabled={busy}>Continuar em nova execução</button></form>}
 {["stopped","failed"].includes(r.status)&&!r.error?.startsWith("Limite de ciclos")&&!r.error?.startsWith("Teste independente")&&<button disabled={busy} onClick={()=>void submit({action:"resume",id:r.id})}>Retomar</button>}
 {["queued","running"].includes(r.status)&&<button disabled={busy} onClick={()=>void submit({action:"stop",id:r.id})}>Desligar</button>}</article>)}</section>
 </div>;
}
