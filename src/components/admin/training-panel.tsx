"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {AdminSkeleton} from "@/components/admin/admin-skeleton";
import type {TrainingRun} from "@/lib/server/admin-panel-data";

const modeHelp={
 audio:"O refinador de áudio nativo ajusta pesos de textura espectral. Não treina a composição musical nem o piano.",
 "3d":"O treino nativo de 3D ajusta o estudante Shap-E e mede F-score contra malhas de referência. Não é o treino da expansão atual do motor.",
 features:"O modo vetorial treina um adaptador sobre pares de vetores; não altera os pesos do gerador."
};
const states:Record<string,string>={queued:"Na fila",running:"Em execução",stopping:"Parando",stopped:"Parada",completed:"Concluída",failed:"Falhou"};

export function TrainingPanel({initialRuns}:{initialRuns:TrainingRun[]|null}){
 const [form,setForm]=useState({engine:"audio",executor:"actions",mode:"features",dataset:"",output:"TheSawX0/Roforge-Training-Checkpoints",samples:100000,testSamples:1000,batch:100,cycles:10,infinite:true,learningRate:0.001,target:99.99});
 const [runs,setRuns]=useState(initialRuns??[]);
 const [hasRuns,setHasRuns]=useState(initialRuns!==null);
 const [error,setError]=useState(initialRuns===null?"Não foi possível consultar a fila de treinamento.":"");
 const [refreshing,setRefreshing]=useState(false);
 const readInFlight=useRef(false);
 const [busy,setBusy]=useState(false);
 const request=useCallback(async(body?:unknown)=>{
  const {data:{session}}=await supabaseBrowser().auth.getSession();
  if(!session)throw new Error("Entre novamente.");
  const res=await fetch("/api/admin/training",{method:body?"POST":"GET",cache:"no-store",headers:{Authorization:"Bearer "+session.access_token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const json=await res.json().catch(()=>null) as {error?:string;runs?:TrainingRun[]}|null;
  if(!res.ok||!json)throw new Error(json?.error??"Falha na requisição");return json;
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
 async function submit(body:unknown){setBusy(true);try{await request(body);await refresh();}catch(e){setError(e instanceof Error?e.message:"Falha ao salvar");}finally{setBusy(false);}}
 const numberField=(key:"samples"|"testSamples"|"batch"|"cycles"|"learningRate"|"target",title:string,step:string,min:number,max:number)=><label>{title}<input type="number" required min={min} max={max} step={step} value={form[key]} disabled={(key==="cycles"&&form.infinite)||(form.mode==="native"&&(key==="batch"||((key==="samples"||key==="testSamples")&&form.engine==="audio")))} onChange={e=>setForm({...form,[key]:Number(e.target.value)})}/></label>;
 return <div className="admin-tab-content admin-training">
 <div className="admin-training-intro"><p>{form.mode==="features"?modeHelp.features:form.engine==="3d"?modeHelp["3d"]:modeHelp.audio}</p>
  <a href="https://github.com/Hashzin-0/Roforge-Clean/blob/main/docs/training.md" target="_blank" rel="noreferrer">Requisitos do dataset e do worker ↗</a>
 </div>
 <form className="admin-list" onSubmit={e=>{e.preventDefault();const {infinite,...config}=form;void submit({action:"start",config:{...config,cycles:infinite?null:config.cycles}});}}>
 <fieldset disabled={busy} className="admin-form admin-training-fields">
 <legend>Configuração</legend>
 <label>Executor<select aria-label="Executor" value={form.executor} onChange={e=>setForm({...form,executor:e.target.value,mode:form.mode,batch:form.batch})}><option value="actions">GitHub Actions (CPU)</option><option value="local">Worker próprio</option></select></label>
 <label>Motor<select aria-label="Motor" value={form.engine} onChange={e=>setForm({...form,engine:e.target.value,samples:e.target.value==="audio"&&form.mode==="native"?100000:form.samples,learningRate:e.target.value==="3d"&&form.mode==="native"?Math.min(form.learningRate,0.001):form.learningRate,testSamples:e.target.value==="audio"?50000:1000,batch:form.mode==="native"?(e.target.value==="3d"?1:256):100})}><option value="audio">Áudio</option><option value="3d">3D</option></select></label>
 <label>Treinamento<select aria-label="Treinamento" value={form.mode} onChange={e=>setForm({...form,mode:e.target.value,testSamples:form.engine==="audio"?50000:1000,batch:e.target.value==="native"?(form.engine==="3d"?1:256):100,samples:e.target.value==="native"?100000:form.samples})}><option value="native">Motor nativo</option><option value="features">Adaptador vetorial</option></select></label>
 {(["dataset","output"] as const).map(k=><label key={k}>{k==="dataset"?"Dataset no Hugging Face":"Repositório de saída no Hugging Face"}<input required placeholder="autor/repositorio" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value.trim()})}/></label>)}
 {numberField("samples",form.mode==="native"&&form.engine==="3d"?"Passos de treino por ciclo":"Amostras por ciclo","1",1,1000000)}
 {numberField("testSamples","Referências de teste","1",1,1000000)}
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
 {runs.map(r=><article className="admin-record" key={r.id}><div className="admin-record-head"><strong>{r.config.engine==="3d"?"3D":"Áudio"} · {r.config.mode==="native"?"Nativo":"Vetorial"}</strong><span>{states[r.status]??r.status}</span></div><p>{r.config.dataset} · Ciclo {r.cycle}</p>
 <p>Índice de avaliação {typeof r.metrics.similarity==="number"?r.metrics.similarity.toFixed(4)+"%":"—"} · Dispositivo {String(r.hardware.device??"aguardando worker")}</p>
 {r.error&&<p role="alert">{r.error}</p>}
 {["stopped","failed"].includes(r.status)&&<button disabled={busy} onClick={()=>void submit({action:"resume",id:r.id})}>Retomar</button>}
 {["queued","running"].includes(r.status)&&<button disabled={busy} onClick={()=>void submit({action:"stop",id:r.id})}>Desligar</button>}</article>)}</section>
 </div>;
}
