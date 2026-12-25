"use client";
import {FloatingNote} from "@/components/ui/floating-field";
import {useEffect,useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
type Opening={role:"admin"|"moderator"|"reviewer";description:string};
type Application={id:string;role:string;status:string};
const names={admin:"Administrador",moderator:"Moderador",reviewer:"Revisor"};
export function TeamApply(){
 const {user,loading:authLoading}=useAuthUser();
 const [openings,setOpenings]=useState<Opening[]>([]);
 const [applications,setApplications]=useState<Application[]>([]);
 const [selected,setSelected]=useState("");
 const [motivation,setMotivation]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function load(){
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   const res=await fetch("/api/v1/team",{cache:"no-store",headers:session?{"Authorization":"Bearer "+session.access_token}:{}});
   const json=await res.json();
   if(!res.ok)throw new Error(String(json.error??"Serviço indisponível"));
   setOpenings(json.openings??[]);setApplications(json.applications??[]);
  }catch(e){setError(e instanceof Error?e.message:"Não foi possível consultar inscrições");}
 }
 useEffect(()=>{void load();},[user?.id]);
 async function submit(){
  setBusy(true);setError("");setMessage("");
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw new Error("Entre com Google antes de enviar a candidatura.");
   const res=await fetch("/api/v1/team",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({role:selected,motivation})});
   const json=await res.json();
   if(!res.ok)throw new Error(String(json.error??"Não foi possível inscrever"));
   setMessage("Candidatura enviada à equipe administrativa.");setMotivation("");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Falha no envio");}
  finally{setBusy(false);}
 }
 return <div className="team-apply">
  <h1>Faça parte da equipe Roforge</h1><p>Os processos seletivos são independentes por cargo. Sua candidatura será analisada pela equipe responsável.</p>
  {error&&<p role="alert" className="admin-alert">{error}</p>}
  {message&&<p role="status" className="admin-notice">{message}</p>}
  <div className="team-openings">{openings.length===0?<p>Não há processos seletivos abertos neste momento.</p>:openings.map(job=><button key={job.role} className={selected===job.role?"selected":""} onClick={()=>setSelected(job.role)}>
   <strong>{names[job.role]}</strong><span>{job.description||"Inscrições abertas"}</span>
  </button>)}</div>
  {!authLoading&&!user&&openings.length>0&&<p>Para se candidatar, entre com Google usando a opção no cabeçalho.</p>}
  {user&&openings.length>0&&<div className="admin-form">
   <label>Cargo selecionado<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Selecione um cargo</option>{openings.map(x=><option value={x.role} key={x.role}>{names[x.role]}</option>)}</select></label>
   <FloatingNote label="Por que você deseja entrar na equipe?" value={motivation} onChange={e=>setMotivation(e.target.value)} rows={6} minLength={30} maxLength={2500}/>
   <button disabled={busy||!selected||motivation.trim().length<30||applications.some(x=>x.role===selected)} onClick={()=>void submit()}>Enviar candidatura</button>
  </div>}
  {user&&applications.length>0&&<section><h2>Minhas candidaturas</h2>{applications.map(a=><p key={a.id}>{names[a.role as keyof typeof names]??a.role}: <strong>{a.status}</strong></p>)}</section>}
 </div>;
}
