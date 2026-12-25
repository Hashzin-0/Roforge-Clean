"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,enc,errorText,nsForKey,type Resource} from "./phase4-client";
type Item={id:string;resource_key:string;author_id:string;title:string;description:string;status:string;target_version:string;progress:number;position:number;request_thread_id:string|null};
const states=[{status:"planned",label:"Planejado"},{status:"in_progress",label:"Em andamento"},{status:"completed",label:"Concluído"},{status:"canceled",label:"Cancelado"}];
export function CommunityRoadmap({resourceKey,namespace}:{resourceKey:string;namespace?:"v3"|"v3.5"}){
 const {user}=useAuthUser();const ns=namespace??nsForKey(resourceKey),root="/api/"+ns+"/community";
 const [resource,setResource]=useState<Resource|null>(null),[items,setItems]=useState<Item[]>([]);
 const [title,setTitle]=useState(""),[description,setDescription]=useState(""),[version,setVersion]=useState(""),[requestId,setRequestId]=useState("");
 const [edit,setEdit]=useState<string|null>(null),[editTitle,setEditTitle]=useState(""),[editDesc,setEditDesc]=useState(""),[editVersion,setEditVersion]=useState(""),[editStatus,setEditStatus]=useState("planned"),[editProgress,setEditProgress]=useState(0);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const load=useCallback(async()=>{const r=await communityRequest(root+"/roadmap/"+enc(resourceKey));setResource(r.resource as Resource);setItems((r.results??[]) as Item[]);},[root,resourceKey]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 const own=Boolean(user&&(resource?.owner_id===user.id||user.app_metadata?.roforge_role==="admin"));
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
 return <section className="community-section phase4-module"><h2>Roadmap</h2><p>Entregas previstas, em desenvolvimento e concluídas. Itens podem estar vinculados a pedidos da comunidade e às versões planejadas.</p>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 <div className="phase4-board">{states.map(({status,label})=><section key={status} className="phase4-column"><h3>{label}</h3>
 {items.filter(x=>x.status===status).length===0&&<p className="community-caption">Sem itens.</p>}
 {items.filter(x=>x.status===status).map(item=><article key={item.id} className="phase4-card"><strong>{item.title}</strong><p>{item.description}</p>{item.target_version&&<small>Versão prevista: {item.target_version}</small>}
 <div className="phase4-progress" role="progressbar" aria-label={item.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progress}><span style={{width:item.progress+"%"}}/></div><small>{item.progress}% concluído</small>
 {item.request_thread_id&&resourceKey.startsWith("community:")&&<p><a href={"/catalogo/comunidade/"+resourceKey.slice(10)+"/topicos/"+item.request_thread_id+"?namespace="+ns}>Pedido relacionado</a></p>}
 {own&&<div className="community-row"><button type="button" disabled={busy} onClick={()=>startEdit(item)}>Editar</button><button type="button" disabled={busy} onClick={()=>void run("/roadmap/"+item.id,"DELETE")}>Excluir</button></div>}</article>)}</section>)}</div>
 {own&&<><form className="community-form phase4-form" onSubmit={e=>void create(e)}><h3>Nova etapa</h3>
 <FloatingField label="Título" required minLength={3} maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/>
 <FloatingNote label="Descrição" value={description} onChange={e=>setDescription(e.target.value)}/>
 <FloatingField label="Versão prevista" maxLength={60} value={version} onChange={e=>setVersion(e.target.value)}/>
 <button disabled={busy} type="submit">Adicionar ao planejamento</button></form>
 {resourceKey.startsWith("community:")&&<form className="community-form phase4-form" onSubmit={e=>void fromRequest(e)}><h3>Converter pedido em etapa</h3>
 <FloatingField label="ID do pedido" required value={requestId} onChange={e=>setRequestId(e.target.value)} placeholder="UUID do pedido"/>
 <button disabled={busy} type="submit">Vincular pedido ao roadmap</button></form>}
 {edit&&<form className="community-form phase4-form" onSubmit={e=>void save(e)}><h3>Editar etapa</h3>
 <FloatingField label="Título" required value={editTitle} onChange={e=>setEditTitle(e.target.value)}/>
 <FloatingNote label="Descrição" value={editDesc} onChange={e=>setEditDesc(e.target.value)}/>
 <FloatingField label="Versão alvo" value={editVersion} onChange={e=>setEditVersion(e.target.value)}/>
 <label>Estado<select value={editStatus} onChange={e=>setEditStatus(e.target.value)}>{states.map(x=><option key={x.status} value={x.status}>{x.label}</option>)}</select></label>
 <label>Progresso: {editProgress}%<input type="range" min={0} max={100} value={editProgress} disabled={editStatus==="completed"} onChange={e=>setEditProgress(Number(e.target.value))}/></label>
 <div className="community-row"><button disabled={busy}>Salvar</button><button type="button" onClick={()=>setEdit(null)}>Cancelar</button></div></form>}</>}
 </section>;
}
