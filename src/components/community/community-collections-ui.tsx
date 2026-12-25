"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import Image from "next/image";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,enc,errorText,type Resource} from "./phase4-client";
import {ResourcePicker} from "./resource-connections";
type Collection={id:string;owner_id:string;slug:string;title:string;description:string;visibility:string;cover_url:string|null;followers?:number;following?:boolean;owner?:{username:string;display_name:string}|null};
type Item={id:string;resource_key:string;notes:string;position:number;resource:Resource};
const root="/api/v3/community";
const modes=[{value:"public",label:"Públicas"},{value:"mine",label:"Minhas"},{value:"following",label:"Seguidas"}];
export function CommunityCollectionsPage(){
 const {user}=useAuthUser();
 const [mode,setMode]=useState("public"),[items,setItems]=useState<Collection[]>([]);
 const [slug,setSlug]=useState(""),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[visibility,setVisibility]=useState("private"),[cover,setCover]=useState("");
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  const x=await communityRequest(root+"/collections"+(mode==="public"?"":"/"+mode));
  setItems((x.results??[]) as Collection[]);setLoading(false);
 },[mode]);
 useEffect(()=>{void load().catch(e=>{setError(errorText(e));setLoading(false);});},[load]);
 async function create(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   const result=await communityRequest(root+"/collections","POST",{slug,title,description,visibility,cover_url:cover.trim()||null});
   setMessage("Coleção criada. Você pode adicionar itens e ordenar recursos na página da coleção.");
   setSlug("");setTitle("");setDescription("");setCover("");await load();
   const obj=result.collection as Collection|undefined;if(obj)window.location.assign("/catalogo/colecoes/"+obj.id);
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 return <section className="community-section phase4-module"><h1>Coleções</h1><p>Reúna Skills, agentes, MCPs, Vaults e assets em coleções privadas, públicas ou não listadas. Coleções públicas podem aparecer na página de qualquer recurso incluído.</p>
 <div className="community-row">{modes.map(m=><button type="button" className={mode===m.value?"selected":""} key={m.value} onClick={()=>setMode(m.value)} disabled={!user&&m.value!=="public"}>{m.label}</button>)}</div>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {loading?<p>Carregando coleções...</p>:items.length?<div className="phase4-card-grid">{items.map(c=><article key={c.id} className="phase4-card">{c.cover_url&&<Image unoptimized width={480} height={270} src={c.cover_url} alt="" className="phase4-cover"/>}<h2><Link href={"/catalogo/colecoes/"+c.id}>{c.title}</Link></h2><p>{c.description}</p><small>{c.visibility==="public"?"Pública":c.visibility==="unlisted"?"Não listada":"Privada"} · {c.owner?.display_name??"Comunidade"}</small></article>)}</div>:<p>Não há coleções para exibir.</p>}
 {user&&<form className="community-form phase4-form" onSubmit={e=>void create(e)}><h2>Criar coleção</h2>
 <FloatingField label="Nome" required minLength={3} maxLength={120} value={title} onChange={e=>{setTitle(e.target.value);setSlug(e.target.value.toLocaleLowerCase("pt-BR").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));}}/>
 <FloatingField label="Identificador" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e=>setSlug(e.target.value)}/>
 <FloatingNote label="Descrição" maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)}/>
 <label>Visibilidade<select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="private">Privada — só você</option><option value="unlisted">Não listada — com link</option><option value="public">Pública — exibida no catálogo</option></select></label>
 <FloatingField label="URL HTTPS da capa (opcional)" type="url" value={cover} onChange={e=>setCover(e.target.value)}/>
 <button disabled={busy} type="submit">{busy?"Criando...":"Criar coleção"}</button></form>}
 </section>;
}
export function CommunityCollectionDetail({id}:{id:string}){
 const {user}=useAuthUser();const [collection,setCollection]=useState<Collection|null>(null),[items,setItems]=useState<Item[]>([]),[error,setError]=useState(""),[selected,setSelected]=useState<Resource|null>(null),[notes,setNotes]=useState(""),[plan,setPlan]=useState<string[]>([]),[warnings,setWarnings]=useState<string[]>([]),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  const x=await communityRequest(root+"/collections/"+enc(id));
  setCollection(x.collection as Collection);setItems((x.items??[]) as Item[]);
 },[id]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 const own=Boolean(user&&collection?.owner_id===user.id);
 async function act(path:string,method:string,body?:unknown){
  setError("");setBusy(true);
  try{await communityRequest(root+path,method,body);await load();}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function add(e:FormEvent){
  e.preventDefault();if(!selected)return;
  await act("/collection-items","POST",{collection_id:id,resource_key:selected.key,notes,position:items.length*10});
  setSelected(null);setNotes("");
 }
 async function shift(item:Item,direction:-1|1){
  const idx=items.findIndex(i=>i.id===item.id),other=items[idx+direction];if(!other)return;
  const a=idx*10,b=(idx+direction)*10;
  setBusy(true);setError("");
  try{await communityRequest(root+"/collection-items/"+enc(item.id),"PATCH",{position:b});await communityRequest(root+"/collection-items/"+enc(other.id),"PATCH",{position:a});await load();}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function generatePlan(){
  setBusy(true);setError("");setWarnings([]);
  try{
   const orders:string[]=[];const issues:string[]=[];
   for(const item of items){
    const namespace=item.resource.kind==="asset"?"v3.5":"v3";
    const d=await communityRequest("/api/"+namespace+"/community/dependency-tree/"+enc(item.resource_key));
    for(const key of (d.install_order??[]) as string[])if(!orders.includes(key))orders.push(key);
    for(const w of (d.warnings??[]) as string[])issues.push(w);
    if(d.install_order===null)issues.push("Ciclo de dependências em "+item.resource.title);
   }
   setPlan(orders);setWarnings([...new Set(issues)]);
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 if(!collection)return <section className="community-section">{error?<p role="alert">{error}</p>:<p>Carregando coleção...</p>}</section>;
 return <section className="community-section phase4-module">
 <p><Link href="/catalogo/colecoes">Coleções</Link> / {collection.title}</p>
 <h1>{collection.title}</h1>{collection.cover_url&&<Image unoptimized width={480} height={270} alt="" src={collection.cover_url} className="phase4-cover"/>}<p>{collection.description}</p><p>{collection.visibility==="public"?"Pública":collection.visibility==="unlisted"?"Não listada":"Privada"} · {collection.followers??0} seguidores</p>
 {error&&<p className="community-error" role="alert">{error}</p>}
 {user&&!own&&<button disabled={busy} onClick={()=>void act("/collection-follows/"+id,collection.following?"DELETE":"PUT")}>{collection.following?"Deixar de seguir":"Seguir coleção"}</button>}
 <h2>Recursos ({items.length})</h2><ol className="phase4-linked">{items.map(item=><li key={item.id}><div className="community-row"><Link href={item.resource.url}>{item.resource.title}</Link><small>{item.resource.kind} · {item.resource.version??"Versão não informada"}</small></div>{item.notes&&<p>{item.notes}</p>}
 {own&&<div className="community-row"><button disabled={busy} onClick={()=>void shift(item,-1)}>Subir</button><button disabled={busy} onClick={()=>void shift(item,1)}>Descer</button><button disabled={busy} onClick={()=>void act("/collection-items/"+item.id,"DELETE")}>Remover</button></div>}
 </li>)}</ol>
 {items.length>0&&<><button type="button" disabled={busy} onClick={()=>void generatePlan()}>Gerar plano de dependências</button>
 {plan.length>0&&<section><h3>Ordem sugerida de instalação (não executada)</h3><ol>{plan.map(key=><li key={key}>{key}</li>)}</ol><p>Confirme licença, compatibilidade e auditoria de cada pacote antes da instalação.</p></section>}
 {warnings.length>0&&<p role="status">Atenção: {warnings.join(" · ")}</p>}</>}
 {own&&<><form className="community-form phase4-form" onSubmit={e=>void add(e)}><h2>Adicionar recursos</h2><ResourcePicker onPick={setSelected}/>{selected&&<p>Selecionado: {selected.title} ({selected.key})</p>}
 <FloatingNote label="Observações" value={notes} maxLength={500} onChange={e=>setNotes(e.target.value)}/><button disabled={!selected||busy}>Adicionar à coleção</button></form>
 <button type="button" onClick={()=>void act("/collections/"+id,"PATCH",{visibility:collection.visibility==="private"?"unlisted":collection.visibility==="unlisted"?"public":"private"})}>Alterar visibilidade</button>
 <button type="button" onClick={async()=>{if(!window.confirm("Excluir esta coleção?"))return;await act("/collections/"+id,"DELETE");window.location.assign("/catalogo/colecoes");}}>Excluir coleção</button></>}
 </section>;
}

export function ResourceCollections({resourceKey}:{resourceKey:string}){
 const {user}=useAuthUser();const [entries,setEntries]=useState<Collection[]>([]),[mine,setMine]=useState<Collection[]>([]),[target,setTarget]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const load=useCallback(async()=>{
  const [publicRows,myRows]=await Promise.all([
   communityRequest(root+"/collections/for/"+enc(resourceKey)),
   user?communityRequest(root+"/collections/mine"):Promise.resolve({results:[]})
  ]);
  setEntries((publicRows.results??[]) as Collection[]);
  setMine((myRows.results??[]) as Collection[]);
 },[resourceKey,user]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 async function add(e:FormEvent){
  e.preventDefault();if(!target)return;setBusy(true);setError("");setMessage("");
  try{await communityRequest(root+"/collection-items","POST",{collection_id:target,resource_key:resourceKey});setMessage("Recurso adicionado à coleção.");await load();}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 return <section className="community-section phase4-module"><h2>Coleções que incluem este recurso</h2>
 <p>Inclui conjuntos públicos da comunidade e seus próprios conjuntos privados.</p>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {entries.length?<ul className="phase4-linked">{entries.map(c=><li key={c.id}><Link href={"/catalogo/colecoes/"+c.id}>{c.title}</Link> · {c.visibility}</li>)}</ul>:<p>Este recurso ainda não aparece em coleções públicas.</p>}
 {user&&<form className="community-form phase4-form" onSubmit={e=>void add(e)}><h3>Adicionar à minha coleção</h3>
 <label>Coleção<select required value={target} onChange={e=>setTarget(e.target.value)}><option value="">Escolher coleção</option>{mine.map(c=><option key={c.id} value={c.id}>{c.title} · {c.visibility}</option>)}</select></label>
 <button disabled={!target||busy}>Adicionar recurso</button>
 <Link href="/catalogo/colecoes">Criar uma nova coleção</Link></form>}
 </section>;
}
