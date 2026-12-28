"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useId,useRef,useState,type FormEvent} from "react";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,enc,errorText,nsForKey} from "./phase4-client";
import {ArrowUpRight,CalendarClock,Flag,GitPullRequest,ListPlus} from "lucide-react";
import {groupRoadmapStatuses,roadmapStates} from "./roadmap-states";
import styles from "./community-roadmap.module.css";
type Item={id:string;resource_key:string;author_id:string;title:string;description:string;status:string;target_version:string;progress:number;position:number;request_thread_id:string|null};
export function CommunityRoadmap({resourceKey,namespace}:{resourceKey:string;namespace?:"v3"|"v3.5"}){
 const {user}=useAuthUser();const ns=namespace??nsForKey(resourceKey),root="/api/"+ns+"/community";
 const [items,setItems]=useState<Item[]>([]);
 const [grant,setGrant]=useState<{resourceKey:string;userId:string|null}|null>(null);
 const userId=user?.id??null;
 const loadSequence=useRef(0);
 const [title,setTitle]=useState(""),[description,setDescription]=useState(""),[version,setVersion]=useState(""),[requestId,setRequestId]=useState("");
 const [edit,setEdit]=useState<string|null>(null),[editTitle,setEditTitle]=useState(""),[editDesc,setEditDesc]=useState(""),[editVersion,setEditVersion]=useState(""),[editStatus,setEditStatus]=useState("planned"),[editProgress,setEditProgress]=useState(0);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [loaded,setLoaded]=useState(false);
 const track=useRef<HTMLDivElement>(null),trackId=useId();
 const slides=groupRoadmapStatuses(items);
 const load=useCallback(async()=>{
  const sequence=++loadSequence.current;
  const r=await communityRequest(root+"/roadmap/"+enc(resourceKey));
  if(sequence!==loadSequence.current)return;
  setItems((r.results??[]) as Item[]);setLoaded(true);
  setGrant(r.can_manage===true&&userId?{resourceKey,userId}:null);
 },[root,resourceKey,userId]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 const own=Boolean(userId&&grant?.resourceKey===resourceKey&&grant.userId===userId);
 async function run(path:string,method:string,body?:unknown){
  setBusy(true);setError("");setMessage("");
  try{await communityRequest(root+path,method,body);setMessage("Roadmap atualizado.");await load();}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function create(e:FormEvent){
  e.preventDefault();await run("/roadmap","POST",{resource_key:resourceKey,title,description,target_version:version,progress:0,status:"planned",position:items.length*10});
  setTitle("");setDescription("");setVersion("");
 }
 async function fromRequest(e:FormEvent){
  e.preventDefault();await run("/roadmap/from-request","POST",{resource_key:resourceKey,thread_id:requestId,target_version:version});
  setRequestId("");
 }
 function startEdit(item:Item){setEdit(item.id);setEditTitle(item.title);setEditDesc(item.description);setEditVersion(item.target_version);setEditStatus(item.status);setEditProgress(item.progress);}
 async function save(e:FormEvent){
  e.preventDefault();if(!edit)return;
  await run("/roadmap/"+edit,"PATCH",{title:editTitle,description:editDesc,target_version:editVersion,status:editStatus,progress:editStatus==="completed"?100:editProgress});
  setEdit(null);
 }
 function showSlide(status:string){
  const rail=track.current,slide=rail?.querySelector<HTMLElement>('[data-status="'+status+'"]');
  if(rail&&slide)rail.scrollTo({left:rail.scrollLeft+slide.getBoundingClientRect().left-rail.getBoundingClientRect().left,
   behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 return <section className={styles.wrap}>
 <header className={styles.header}><span className={styles.kicker}><Flag size={16} aria-hidden="true"/> Desenvolvimento</span>
 <h2>Roadmap</h2><p>Acompanhe as próximas entregas, o que está em andamento e o que já foi concluído.</p></header>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {slides.length>0?<div className={styles.carousel} role="region" aria-label="Etapas por estado" aria-roledescription="carrossel">
 {slides.length>1&&<nav className={styles.navigation} aria-label="Ir a um estado">{slides.map(({status,label,entries})=>
  <button key={status} type="button" aria-controls={trackId} onClick={()=>showSlide(status)}>{label} <span>{entries.length}</span></button>
 )}</nav>}
 <div id={trackId} ref={track} className={styles.track} data-single={slides.length===1} tabIndex={0} role="group" aria-label="Lista de estados rolável">
 {slides.map(({status,label,entries},index)=><section key={status} data-status={status} className={styles.column} role="group" aria-roledescription="slide" aria-label={label+" ("+(index+1)+" de "+slides.length+")"}><h3><span aria-hidden="true" className={styles.dot}/>{label}<span className={styles.count}>{entries.length}</span></h3>
 {entries.map(item=><article key={item.id} className={styles.card}><strong>{item.title}</strong>{item.description&&<p>{item.description}</p>}
 {item.target_version&&<small>Versão prevista: {item.target_version}</small>}
 <progress aria-label={"Progresso: "+item.title} max={100} value={item.progress}/><small>{item.progress}% concluído</small>
 {item.request_thread_id&&resourceKey.startsWith("community:")&&<a className={styles.requestLink} href={"/catalogo/comunidade/"+resourceKey.slice(10)+"/topicos/"+item.request_thread_id+"?namespace="+ns}>Pedido relacionado <ArrowUpRight size={14} aria-hidden="true"/></a>}
 {own&&<div className={styles.actions}><button type="button" disabled={busy} onClick={()=>startEdit(item)}>Editar</button><button type="button" disabled={busy} onClick={()=>void run("/roadmap/"+item.id,"DELETE")}>Excluir</button></div>}</article>)}</section>)}
 </div></div>:!error&&<div className={styles.empty} role="status"><CalendarClock size={21} aria-hidden="true"/><span>{loaded?"Nenhuma etapa publicada ainda.":"Consultando o planejamento…"}</span></div>}
 {own&&<><form className={styles.form} onSubmit={e=>void create(e)}><h3><ListPlus size={19} aria-hidden="true"/> Nova etapa</h3>
 <FloatingField label="Título" required minLength={3} maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/>
 <FloatingNote label="Descrição" value={description} onChange={e=>setDescription(e.target.value)}/>
 <FloatingField label="Versão prevista" maxLength={60} value={version} onChange={e=>setVersion(e.target.value)}/>
 <button disabled={busy} type="submit">Adicionar ao planejamento</button></form>
 {resourceKey.startsWith("community:")&&<form className={styles.form} onSubmit={e=>void fromRequest(e)}><h3><GitPullRequest size={19} aria-hidden="true"/> Converter pedido em etapa</h3>
 <FloatingField label="ID do pedido" required value={requestId} onChange={e=>setRequestId(e.target.value)} placeholder="UUID do pedido"/>
 <button disabled={busy} type="submit">Vincular pedido ao roadmap</button></form>}
 {edit&&<form className={styles.form} onSubmit={e=>void save(e)}><h3><Flag size={19} aria-hidden="true"/> Editar etapa</h3>
 <FloatingField label="Título" required value={editTitle} onChange={e=>setEditTitle(e.target.value)}/>
 <FloatingNote label="Descrição" value={editDesc} onChange={e=>setEditDesc(e.target.value)}/>
 <FloatingField label="Versão alvo" value={editVersion} onChange={e=>setEditVersion(e.target.value)}/>
 <label>Estado<select value={editStatus} onChange={e=>setEditStatus(e.target.value)}>{roadmapStates.map(x=><option key={x.status} value={x.status}>{x.label}</option>)}</select></label>
 <label>Progresso: {editProgress}%<input type="range" min={0} max={100} value={editProgress} disabled={editStatus==="completed"} onChange={e=>setEditProgress(Number(e.target.value))}/></label>
 <div className={styles.actions}><button disabled={busy}>Salvar</button><button type="button" onClick={()=>setEdit(null)}>Cancelar</button></div></form>}</>}
 </section>;
}
