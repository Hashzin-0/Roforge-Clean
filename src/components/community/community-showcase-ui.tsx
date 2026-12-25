"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import Image from "next/image";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,enc,encodeMedia,errorText,nsForKey,type Resource} from "./phase4-client";
import {ResourcePicker} from "./resource-connections";
type Media={name:string;mediaType:string;bytes:number;url:string|null};
type Showcase={id:string;owner_id:string;primary_resource_key:string;title:string;description:string;demo_url:string|null;status:string;created_at:string;resource:Resource;media:Media[]};
const card=(s:Showcase)=><article className="phase4-card" key={s.id}>
 {s.media[0]?.url&&(s.media[0].mediaType.startsWith("image/")?<Image unoptimized width={480} height={270} className="phase4-cover" alt={s.title} loading="lazy" src={s.media[0].url}/>:<video className="phase4-cover" controls preload="metadata" src={s.media[0].url}/>)}
 <h3><Link href={"/catalogo/showcase/"+s.id}>{s.title}</Link></h3><p>{s.description}</p><small>{s.status==="approved"?"Publicado":s.status==="pending"?"Aguardando moderação":"Recusado"} · {s.resource?.kind??"recurso"}</small>
 </article>;
export function CommunityShowcaseGallery({resourceKey,namespace}:{resourceKey?:string;namespace?:"v3"|"v3.5"}){
 const {user}=useAuthUser(),ns=namespace??(resourceKey?nsForKey(resourceKey):"v3"),root="/api/"+ns+"/community";
 const [mode,setMode]=useState("public"),[rows,setRows]=useState<Showcase[]>([]);
 const [title,setTitle]=useState(""),[description,setDescription]=useState(""),[demo,setDemo]=useState(""),[selected,setSelected]=useState<string[]>(resourceKey?[resourceKey]:[]);
 const [files,setFiles]=useState<File[]>([]),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const admin=Boolean(user?.app_metadata?.roforge_role==="admin");
 const load=useCallback(async()=>{
  const url=root+"/showcases"+(mode==="mine"?"/mine":"")+(resourceKey?"?resource_key="+enc(resourceKey):"")+
   (mode==="moderation"?(resourceKey?"&":"?")+"moderation=pending":"");
  const data=await communityRequest(url);
  setRows((data.results??[]) as Showcase[]);setLoading(false);
 },[root,mode,resourceKey]);
 useEffect(()=>{void load().catch(e=>{setError(errorText(e));setLoading(false);});},[load]);
 async function submit(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   if(!selected.length)throw new Error("Selecione pelo menos um recurso.");
   if(files.length<1||files.length>4)throw new Error("Envie de 1 a 4 mídias.");
   const media=await Promise.all(files.map(encodeMedia));
   const payload={primary_resource_key:selected[0],resource_keys:selected,title,description,demo_url:demo.trim()||null,media};
   const data=await communityRequest(root+"/showcases","POST",payload);
   setMessage(String(data.message??"Demonstração enviada para moderação."));
   setTitle("");setDescription("");setDemo("");setFiles([]);setSelected(resourceKey?[resourceKey]:[]);await load();
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function moderate(id:string,status:"approved"|"rejected"){
  setBusy(true);setError("");
  try{await communityRequest(root+"/showcases/"+id,"PATCH",{status});await load();}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 return <section className="community-section phase4-module"><h2>Showcase — projetos e resultados</h2>
 <p>Projetos apresentados pela comunidade, com mídia submetida à auditoria e moderação. Um Showcase não equivale automaticamente a uma avaliação verificada.</p>
 <div className="community-row"><button className={mode==="public"?"selected":""} onClick={()=>setMode("public")}>Publicados</button>{user&&<button className={mode==="mine"?"selected":""} onClick={()=>setMode("mine")}>Meus envios</button>}{admin&&<button className={mode==="moderation"?"selected":""} onClick={()=>setMode("moderation")}>Aguardando aprovação</button>}</div>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {loading?<p>Carregando Showcases...</p>:rows.length?<div className="phase4-card-grid">{rows.map(s=><div key={s.id}>{card(s)}
 {admin&&mode==="moderation"&&<div className="community-row"><button disabled={busy} onClick={()=>void moderate(s.id,"approved")}>Aprovar</button><button disabled={busy} onClick={()=>void moderate(s.id,"rejected")}>Recusar</button></div>}</div>)}</div>:<p>Não há demonstrações neste filtro.</p>}
 {user&&<form className="community-form phase4-form" onSubmit={e=>void submit(e)}><h3>Publicar demonstração</h3>
 <FloatingField label="Título" required minLength={4} maxLength={140} value={title} onChange={e=>setTitle(e.target.value)}/>
 <FloatingNote label="Descrição do projeto" required minLength={15} maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)}/>
 <FloatingField label="Link da demonstração (HTTPS, opcional)" type="url" value={demo} onChange={e=>setDemo(e.target.value)}/>
 <h4>Skills, agentes, MCPs, Vaults e assets utilizados</h4>
 <ResourcePicker onPick={r=>setSelected(prev=>prev.includes(r.key)?prev:prev.length>=8?prev:[...prev,r.key])}/>
 {selected.length>0&&<ul className="phase4-linked">{selected.map((key,index)=><li key={key}>{index===0&&<strong>Principal · </strong>}{key} <button type="button" onClick={()=>setSelected(s=>s.filter(v=>v!==key))}>Remover</button></li>)}</ul>}
 <label>Imagens ou vídeos (PNG/JPG/MP4, até quatro arquivos de 1,5 MB)<input required type="file" multiple accept="image/png,image/jpeg,video/mp4" onChange={e=>setFiles([...e.target.files??[]])}/></label>
 {files.length>0&&<p>{files.map(f=>f.name).join(", ")}</p>}
 <small>Publicações ficam pendentes de aprovação humana; arquivos passam por antivírus antes do armazenamento.</small>
 <button type="submit" disabled={busy||!selected.length}>{busy?"Auditando...":"Enviar Showcase"}</button></form>}
 </section>;
}
export function CommunityShowcaseDetail({id}:{id:string}){
 const {user}=useAuthUser();const [item,setItem]=useState<Showcase|null>(null),[related,setRelated]=useState<Resource[]>([]),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const [editing,setEditing]=useState(false),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[demo,setDemo]=useState("");
 const load=useCallback(async()=>{
  let result:Record<string,unknown>|null=null;
  for(const ns of ["v3","v3.5"]){
   try{result=await communityRequest("/api/"+ns+"/community/showcases/"+enc(id));break;}catch{}
  }
  if(!result)throw new Error("Showcase não disponível");
  const s=result.showcase as Showcase;setItem(s);setRelated((result.resources??[]) as Resource[]);
  setTitle(s.title);setDescription(s.description);setDemo(s.demo_url??"");
 },[id]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 async function act(method:string,data?:unknown){
  if(!item)return;setBusy(true);setError("");setMessage("");
  try{
   await communityRequest("/api/v3/community/showcases/"+enc(item.id),method,data);
   if(method==="DELETE"){window.location.assign("/catalogo/showcase");return;}
   setMessage("Showcase atualizado; alterações aguardam nova moderação.");setEditing(false);await load();
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 if(!item)return <section className="community-section">{error?<p role="alert">{error}</p>:<p>Carregando demonstração...</p>}</section>;
 const own=Boolean(user&&(user.id===item.owner_id||user.app_metadata?.roforge_role==="admin"));
 return <section className="community-section phase4-module">
 <p><Link href="/catalogo/showcase">Showcase</Link> / {item.title}</p>
 <h1>{item.title}</h1><p>{item.description}</p>
 <p>Estado: {item.status==="approved"?"Publicado":item.status==="pending"?"Aguardando aprovação":"Recusado"}</p>
 {item.demo_url&&<p><a href={item.demo_url} target="_blank" rel="noopener noreferrer">Abrir demonstração externa</a></p>}
 <div className="phase4-gallery">{item.media.map((m,index)=>m.url?<figure key={index}>
 {m.mediaType.startsWith("image/")?<Image unoptimized width={480} height={270} src={m.url} alt={m.name}/>:<video src={m.url} controls playsInline preload="metadata"/>}
 <figcaption>{m.name}</figcaption></figure>:null)}</div>
 <h2>Recursos utilizados</h2><ul className="phase4-linked">{related.map(r=><li key={r.key}><Link href={r.url}>{r.title}</Link> · {r.kind}</li>)}</ul>
 <p>Esta galeria demonstra um projeto; não certifica que o resultado foi causado exclusivamente pelas ferramentas mencionadas.</p>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {own&&<><button type="button" onClick={()=>setEditing(!editing)}>Editar descrição</button><button type="button" disabled={busy} onClick={async()=>{if(window.confirm("Excluir este Showcase?"))await act("DELETE");}}>Excluir</button>
 {editing&&<form className="community-form phase4-form" onSubmit={e=>{e.preventDefault();void act("PATCH",{title,description,demo_url:demo.trim()||null});}}>
 <FloatingField label="Título" required value={title} onChange={e=>setTitle(e.target.value)}/>
 <FloatingNote label="Descrição" required value={description} onChange={e=>setDescription(e.target.value)}/>
 <FloatingField label="Demonstração externa" type="url" value={demo} onChange={e=>setDemo(e.target.value)}/>
 <button disabled={busy}>Salvar e reenviar para aprovação</button></form>}</>}
 </section>;
}
