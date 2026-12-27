"use client";
import {Archive,ArrowUpRight,Combine,Info,ListTree,Network,Sparkles} from "lucide-react";
import {BeveledTabStroke} from "../catalog/beveled-tab-stroke";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,enc,errorText,nsForKey,type Resource} from "./phase4-client";
type Rel={id:string;source_key:string;target_key:string;relation:string;notes:string;version_constraint:string;status:string;submitted_by:string;target:Resource|null};
type Collections={id:string;title:string;visibility:string};
const relationNames:Record<string,string>={
 requires:"Obrigatória",optional:"Opcional",development:"Desenvolvimento",
 incompatible:"Incompatível",works_with:"Combina com",similar:"Semelhante"
};
const defaultKind="works_with";
export function ResourcePicker({onPick}:{onPick:(resource:Resource)=>void}){
 const [q,setQ]=useState(""),[found,setFound]=useState<Resource[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState("");
 async function search(){
  setLoading(true);setError("");
  try{const result=await communityRequest("/api/v3/community/resources?q="+enc(q.trim()));setFound((result.results??[]) as Resource[]);}
  catch(e){setError(errorText(e));}finally{setLoading(false);}
 }
 return <div className="phase4-picker"><div className="community-row"><input aria-label="Buscar recurso no catálogo" placeholder="Buscar Skills, agentes, MCPs, Vaults, assets..." value={q} onChange={e=>setQ(e.target.value)}/><button type="button" disabled={loading||q.trim().length<2} onClick={()=>void search()}>Buscar</button></div>
 {error&&<p role="alert" className="community-error">{error}</p>}
 {found.length>0&&<ul className="phase4-search-results">{found.map(item=><li key={item.key}><button type="button" onClick={()=>{onPick(item);setFound([]);setQ(item.title);}}>{item.title} <small>{item.kind} · {item.category}</small></button></li>)}</ul>}</div>;
}
export function ResourceConnections({resourceKey,ownerId,full=true,namespace}:{resourceKey:string;ownerId?:string|null;full?:boolean;namespace?:"v3"|"v3.5"}){
 const {user}=useAuthUser();
 const ns=namespace??nsForKey(resourceKey);
 const root="/api/"+ns+"/community";
 const [deps,setDeps]=useState<Rel[]>([]),[combos,setCombos]=useState<Rel[]>([]);
 const [suggestions,setSuggestions]=useState<Array<Resource&{reason:string}>>([]);
 const [collections,setCollections]=useState<Collections[]>([]),[sourceOwner,setSourceOwner]=useState<string|null>(null);
 const [relation,setRelation]=useState(defaultKind),[target,setTarget]=useState(""),[externalName,setExternalName]=useState(""),[externalUrl,setExternalUrl]=useState(""),[notes,setNotes]=useState(""),[version,setVersion]=useState("");
 const [loaded,setLoaded]=useState(false),[treeBusy,setTreeBusy]=useState(false);
 const [order,setOrder]=useState<string[]|null>(null),[warnings,setWarnings]=useState<string[]>([]);
 const [error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const canManage=Boolean(user&&(user.id===(ownerId??sourceOwner)||user.app_metadata?.roforge_role==="admin"));
 const load=useCallback(async()=>{
  const [a,b,c]=await Promise.all([
   communityRequest(root+"/relations/"+enc(resourceKey)),
   communityRequest(root+"/suggestions/"+enc(resourceKey)),
   communityRequest(root+"/collections/for/"+enc(resourceKey))
  ]);
  setSourceOwner((a.resource as Resource|undefined)?.owner_id??null);
  setDeps((a.dependencies??[]) as Rel[]);setCombos((a.combinations??[]) as Rel[]);
  setSuggestions((b.results??[]) as Array<Resource&{reason:string}>);
  setCollections((c.results??[]) as Collections[]);setLoaded(true);
 },[root,resourceKey]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 async function submit(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   const data=await communityRequest(root+"/relations","POST",{
    source_key:resourceKey,target_key:target.trim(),relation,
    version_constraint:version.trim(),notes:notes.trim(),
    ...(target.startsWith("external:")?{target_label:externalName.trim(),target_url:externalUrl.trim()}: {})
   });
   setMessage(String(data.message??"Relação registrada."));setTarget("");setNotes("");setVersion("");
   await load();
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function moderate(id:string,status:"approved"|"rejected"){
  try{await communityRequest(root+"/relations/"+enc(id),"PATCH",{status});await load();}catch(e){setError(errorText(e));}
 }
 async function remove(id:string){
  try{await communityRequest(root+"/relations/"+enc(id),"DELETE");await load();}catch(e){setError(errorText(e));}
 }
 async function tree(){
  setTreeBusy(true);setError("");
  try{const a=await communityRequest(root+"/dependency-tree/"+enc(resourceKey));setOrder((a.install_order??null) as string[]|null);setWarnings((a.warnings??[]) as string[]);}
  catch(e){setError(errorText(e));}finally{setTreeBusy(false);}
 }
 const draw=(rows:Rel[])=><ul className="phase4-linked">{rows.map(x=><li key={x.id}><div className="community-row"><strong>{relationNames[x.relation]??x.relation}</strong>{x.status==="pending"&&<small>Proposta pendente</small>}</div>
 {x.target?.url?<Link href={x.target.url}>{x.target.title}</Link>:<span>{x.target?.title??x.target_key}</span>}
 {x.version_constraint&&<small> · versões: {x.version_constraint}</small>}{x.notes&&<p>{x.notes}</p>}
 {canManage&&x.status==="pending"&&<div className="community-row"><button type="button" onClick={()=>void moderate(x.id,"approved")}>Aprovar</button><button type="button" onClick={()=>void moderate(x.id,"rejected")}>Recusar</button></div>}
 {(canManage||x.submitted_by===user?.id)&&<button type="button" onClick={()=>void remove(x.id)}>Remover relação</button>}
 </li>)}</ul>;
 const pending=(message:string)=><p className="catalog-connections-empty">{loaded?message:error?"Dados indisponíveis.":"Carregando…"}</p>;
 return <section className="community-section phase4-module catalog-connections">
 <header className="catalog-connections-header">
  <div className="catalog-connections-kicker"><Network size={16} aria-hidden="true"/> Conexões do catálogo</div>
  <h2>Dependências e combinações</h2>
  <p><Info size={16} aria-hidden="true"/> Requisitos declarados não são o mesmo que sugestões. Tags parecidas não garantem compatibilidade.</p>
 </header>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 <div className="catalog-connections-grid">
  <section className="catalog-connections-card catalog-connections-requirements">
   <h3><ListTree size={19} aria-hidden="true"/> Dependências e requisitos</h3>
   {deps.length?draw(deps):pending("Nenhuma dependência declarada.")}
   <button className="catalog-connections-analyze" type="button" disabled={!loaded||treeBusy} onClick={()=>void tree()}><ListTree size={15} aria-hidden="true"/>{treeBusy?"Analisando…":"Analisar ordem de dependências"}<BeveledTabStroke cut={8} outer/></button>
   {order&&<div className="catalog-connections-order" role="status">{order.length?<><strong>Ordem de instalação</strong><ol>{order.map(key=><li key={key}>{key}</li>)}</ol></>:<span>Nenhuma etapa adicional de instalação.</span>}</div>}
   {warnings.length>0&&<p role="status">Avisos: {warnings.join(" · ")}</p>}
  </section>
  <section className="catalog-connections-card">
   <h3><Combine size={19} aria-hidden="true"/> Combinações confirmadas</h3>
   {combos.length?draw(combos):pending("Nenhuma combinação confirmada pelo autor ainda.")}
  </section>
  <section className="catalog-connections-card">
   <h3><Sparkles size={19} aria-hidden="true"/> Recursos semelhantes</h3>
   {suggestions.length?<ul className="phase4-linked">{suggestions.map(x=><li key={x.key}><Link href={x.url}>{x.title}<ArrowUpRight size={13} aria-hidden="true"/></Link><small>{x.kind} · {x.reason}</small></li>)}</ul>:pending("Sem sugestões por metadados neste momento.")}
  </section>
  <section className="catalog-connections-card">
   <h3><Archive size={19} aria-hidden="true"/> Coleções públicas</h3>
   {collections.length?<ul className="phase4-linked">{collections.map(x=><li key={x.id}><Link href={"/catalogo/colecoes/"+x.id}>{x.title}<ArrowUpRight size={13} aria-hidden="true"/></Link></li>)}</ul>:pending("Este recurso não aparece em coleções públicas.")}
  </section>
 </div>
 {user&&full&&<form className="community-form phase4-form" onSubmit={e=>void submit(e)}>
 <h3>{canManage?"Gerenciar requisitos e combinações":"Sugerir combinação ao autor"}</h3>
 <label>Tipo de relação<select value={relation} onChange={e=>setRelation(e.target.value)}>
 {(canManage?Object.entries(relationNames):Object.entries(relationNames).filter(([id])=>["works_with","similar"].includes(id))).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <ResourcePicker onPick={v=>{setTarget(v.key);setExternalName("");setExternalUrl("");}}/>
 <FloatingField label="Chave selecionada ou biblioteca externa" required value={target} placeholder="catalog:skill:slug ou external:library-name" onChange={e=>setTarget(e.target.value)}/>
 {target.startsWith("external:")&&<><FloatingField label="Nome da biblioteca" required value={externalName} onChange={e=>setExternalName(e.target.value)}/><FloatingField label="Fonte HTTPS" required type="url" value={externalUrl} onChange={e=>setExternalUrl(e.target.value)}/></>}
 <FloatingField label="Versão necessária (opcional)" value={version} onChange={e=>setVersion(e.target.value)} placeholder=">=1.2.0, por exemplo"/>
 <FloatingNote label="Observações" value={notes} onChange={e=>setNotes(e.target.value)}/>
 <button type="submit" disabled={busy||!target}>{busy?"Registrando...":"Adicionar relação"}</button></form>}
 </section>;
}
