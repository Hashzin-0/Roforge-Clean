"use client";
import Link from "next/link";
import {useCallback,useEffect,useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
type Run={id:string;status:string;cycle:number;config:{engine:string;dataset:string;mode?:string;executor?:string};metrics:Record<string,unknown>;hardware:Record<string,unknown>;error:string|null};
export function TrainingPanel(){
 const [form,setForm]=useState({engine:"audio",executor:"actions",mode:"features",dataset:"",output:"TheSawX0/Roforge-Training-Checkpoints",samples:100000,testSamples:1000,batch:100,cycles:10,infinite:true,learningRate:0.001,target:99.99});
 const [runs,setRuns]=useState<Run[]>([]);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const request=useCallback(async(body?:unknown)=>{
  const {data:{session}}=await supabaseBrowser().auth.getSession();
  if(!session)throw new Error("Entre novamente.");
  const res=await fetch("/api/admin/training",{method:body?"POST":"GET",cache:"no-store",headers:{Authorization:"Bearer "+session.access_token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const json=await res.json();if(!res.ok)throw new Error(json.error??"Falha na requisição");return json;
 },[]);
 const refresh=useCallback(async()=>{try{const data=await request();setRuns(data.runs);setError("");}catch(e){setError(e instanceof Error?e.message:"Falha ao consultar");}},[request]);
 useEffect(()=>{void refresh();const timer=setInterval(()=>void refresh(),15000);return ()=>clearInterval(timer);},[refresh]);
 async function submit(body:unknown){setBusy(true);try{await request(body);await refresh();}catch(e){setError(e instanceof Error?e.message:"Falha ao salvar");}finally{setBusy(false);}}
 const numberField=(key:"samples"|"testSamples"|"batch"|"cycles"|"learningRate"|"target",title:string,step:string,min:number,max:number)=><label>{title}<input type="number" required min={min} max={max} step={step} value={form[key]} disabled={(key==="cycles"&&form.infinite)||(form.mode==="native"&&(key==="batch"||((key==="samples"||key==="testSamples")&&form.engine==="audio")))} onChange={e=>setForm({...form,[key]:Number(e.target.value)})}/></label>;
 return <div className="admin-shell"><nav><Link href="/admin">Voltar à administração</Link></nav>
 <main><h1>Treinamento IA</h1><p>Treine os motores nativos configurados no worker ou um adaptador de vetores pareados. Os checkpoints são publicados no Hugging Face.</p>
 <form className="admin-list" onSubmit={e=>{e.preventDefault();const {infinite,...config}=form;void submit({action:"start",config:{...config,cycles:infinite?null:config.cycles}});}}>
 <fieldset disabled={busy} style={{display:"grid",gap:12,gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))"}}>
 <legend>Configuração</legend>
 <label>Executor<select value={form.executor} onChange={e=>setForm({...form,executor:e.target.value,mode:form.mode,batch:form.batch})}><option value="actions">GitHub Actions (CPU)</option><option value="local">Worker próprio</option></select></label>
 <label>Motor<select value={form.engine} onChange={e=>setForm({...form,engine:e.target.value,samples:e.target.value==="audio"&&form.mode==="native"?100000:form.samples,learningRate:e.target.value==="3d"&&form.mode==="native"?Math.min(form.learningRate,0.001):form.learningRate,testSamples:e.target.value==="audio"?50000:1000,batch:form.mode==="native"?(e.target.value==="3d"?1:256):100})}><option value="audio">Áudio</option><option value="3d">3D</option></select></label>
 <label>Treinamento<select value={form.mode} onChange={e=>setForm({...form,mode:e.target.value,testSamples:form.engine==="audio"?50000:1000,batch:e.target.value==="native"?(form.engine==="3d"?1:256):100,samples:e.target.value==="native"?100000:form.samples})}><option value="native">Motor nativo</option><option value="features">Adaptador vetorial</option></select></label>
 {(["dataset","output"] as const).map(k=><label key={k}>{k==="dataset"?"Dataset HF":"Repositório HF de saída"}<input required placeholder="autor/repositorio" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value.trim()})}/></label>)}
 {numberField("samples",form.mode==="native"&&form.engine==="3d"?"Passos de treino por ciclo":"Amostras por ciclo","1",1,1000000)}
 {numberField("testSamples","Referências de teste","1",1,1000000)}
 {numberField("batch","Teto do lote","1",1,50000)}
 {numberField("cycles","Ciclos","1",1,1000000)}
 {numberField("learningRate","Taxa de aprendizado","0.000001",0.000001,0.1)}
 {numberField("target","Meta da métrica (%)","0.01",0.01,100)}
 <label><input type="checkbox" checked={form.infinite} onChange={e=>setForm({...form,infinite:e.target.checked})}/> Sem limite de ciclos até atingir a meta</label>
 <button type="submit">Adicionar à fila</button></fieldset></form>
 {error&&<p role="alert">{error}</p>}
 <p>No Actions, o processamento é feito em CPU. A fila é consultada periodicamente e a retomada ocorre após cada trecho. Para iniciar manualmente, abra GitHub → Actions → Treinamento CPU → Run workflow.</p>
 <section className="admin-list"><h2>Execuções</h2>{runs.length===0&&<p>Nenhuma execução.</p>}
 {runs.map(r=><article className="admin-record" key={r.id}><strong>{r.config.engine} · {r.status}</strong><p>{r.config.dataset} · Ciclo {r.cycle}</p>
 <p>Índice de avaliação {typeof r.metrics.similarity==="number"?r.metrics.similarity.toFixed(4)+"%":"—"} · Dispositivo {String(r.hardware.device??"aguardando worker")}</p>
 {r.error&&<p role="alert">{r.error}</p>}
 {["stopped","failed"].includes(r.status)&&<button disabled={busy} onClick={()=>void submit({action:"resume",id:r.id})}>Retomar</button>}
 {["queued","running"].includes(r.status)&&<button disabled={busy} onClick={()=>void submit({action:"stop",id:r.id})}>Desligar</button>}</article>)}</section>
 <p>O modo nativo exige um dataset HF preparado com roforge-training.json. Áudio avalia textura espectral, e 3D compara malhas geradas às referências. O adaptador mede distância vetorial. Consulte docs/training.md para o formato dos dados.</p>
 </main></div>;
}

