"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {Bell} from "lucide-react";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {supabaseBrowser} from "@/lib/supabase/client";
import {Kind,requestGroup} from "@/lib/community/schema";

type Namespace="v3"|"v3.5";
type Author={username:string;display_name:string};
type Thread={id:string;submission_id:string;author_id:string;kind:"discussion"|"request";title:string;body:string;status:string;created_at:string;author?:Author|null;votes?:number};
type Reply={id:string;author_id:string;body:string;created_at:string;author?:Author|null};
type Entry={id:string;owner_id:string;kind:string;title:string;version:string;support_status:string;status:string};
type Notify={id:string;kind:string;title:string;body:string;target_url?:string|null;submission_id:string|null;namespace?:Namespace;created_at:string;read_at:string|null};
type Version={id:string;version:string;changelog:string;status:string;file_manifest:Array<{path:string;bytes:number}>;published_at:string};
const categories=Kind.options;
const label:Record<string,string>={
 unseen:"Não visto",seen:"Visto",analyzing:"Analisando",in_progress:"Em andamento",
 completed:"Finalizado",rejected:"Recusado",duplicate:"Duplicado",open:"Aberta",closed:"Fechada",
 active:"Suporte ativo",limited:"Suporte limitado",paused:"Em pausa",discontinued:"Descontinuado",
 one_off:"Versão única · sem suporte",unspecified:"Suporte não informado"
};
const groupNames:Record<string,string>={pendentes:"Não visto / visto",andamento:"Analisando / em andamento",finalizados:"Finalizado / recusado / duplicado"};
const supportStates=["active","limited","paused","discontinued","one_off","unspecified"] as const;
const requestStates=["unseen","seen","analyzing","in_progress","completed","rejected","duplicate"];
const root=(ns:Namespace)=>"/api/"+ns+"/community";
const detailUrl=(id:string,ns:Namespace)=>"/catalogo/comunidade/"+id+"?namespace="+ns+"&tab=geral";
const actionUrl=(id:string,section:string,ns:Namespace)=>{
 const [tab,arg]=section.split("/");
 const params=new URLSearchParams({namespace:ns,tab:tab==="topicos"?"discussoes":tab});
 if(tab==="topicos"&&arg)params.set("thread",arg);
 if(tab==="pedidos"&&arg)params.set("group",arg);
 return "/catalogo/comunidade/"+id+"?"+params.toString();
};
async function api(url:string,method="GET",payload?:unknown){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 const response=await fetch(url,{method,cache:"no-store",headers:{
  ...(payload?{"Content-Type":"application/json"}:{}),
  ...(session?{Authorization:"Bearer "+session.access_token}:{})
 },...(payload?{body:JSON.stringify(payload)}:{})});
 const result:Record<string,unknown>=await response.json().catch(()=>({error:"INVALID_RESPONSE"}));
 if(!response.ok)throw new Error(String(result.error??"HTTP "+response.status));
 return result;
}
const errText=(e:unknown)=>e instanceof Error?e.message:"Operação não disponível";
async function encodeFile(file:File){
 if(file.size>1_000_000)throw new Error("Limite: até 1 MB por arquivo");
 if(/\.(md|txt|json|ya?ml|toml|xml|csv|ini|lua|luau|ts|tsx|js|jsx|py|html|css|sql)$/i.test(file.name))return {path:file.name,content:await file.text()};
 const bytes=new Uint8Array(await file.arrayBuffer());
 let data="";for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return {path:file.name,content:btoa(data),encoding:"base64",mediaType:file.type||"application/octet-stream"};
}
export function CommunityNavigation({id,namespace,active}:{id:string;namespace:Namespace;active?:string}){
 const items=[
  {key:"geral",title:"Visão geral",url:detailUrl(id,namespace)},
  {key:"discussoes",title:"Discussões",url:actionUrl(id,"discussoes",namespace)},
  {key:"pedidos",title:"Pedidos",url:actionUrl(id,"pedidos/pendentes",namespace)},
  {key:"versoes",title:"Versões",url:actionUrl(id,"versoes",namespace)},
  {key:"dependencias",title:"Dependências / combos",url:actionUrl(id,"dependencias",namespace)},
  {key:"colecoes",title:"Coleções",url:actionUrl(id,"colecoes",namespace)},
  {key:"roadmap",title:"Roadmap",url:actionUrl(id,"roadmap",namespace)},
  {key:"faq",title:"FAQ",url:actionUrl(id,"faq",namespace)},
  {key:"showcase",title:"Showcase",url:actionUrl(id,"showcase",namespace)}
 ];
 return <nav className="community-section-switcher" aria-label="Seções da publicação"><details><summary><span>{items.find(v=>v.key===active)?.title??"Visão geral"}</span><span aria-hidden="true">⌄</span></summary><div className="community-section-options">{items.map(v=><Link key={v.key} aria-current={active===v.key?"page":undefined} className={active===v.key?"selected":""} href={v.url}>{v.title}</Link>)}</div></details></nav>;
}
export function CommunityFollow({authorId}:{authorId:string}){
 const {user}=useAuthUser();
 const [following,setFollowing]=useState(false),[all,setAll]=useState(true),[selected,setSelected]=useState<string[]>([]),[followers,setFollowers]=useState(0);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const reload=useCallback(async()=>{
  const data=await api("/api/v1/community/follows/"+authorId);
  setFollowers(Number(data.followers??0));setFollowing(Boolean(data.following));
  const cats=(data.categories??[]) as string[];setAll(!cats.length);setSelected(cats);
 },[authorId]);
 useEffect(()=>{void reload().catch(e=>setError(errText(e)));},[reload]);
 async function update(nextFollowing:boolean,nextAll=all,nextCats=selected){
  setBusy(true);setError("");
  try{
   await api("/api/v1/community/follows/"+authorId,nextFollowing?"PUT":"DELETE",nextFollowing?{categories:nextAll?[]:nextCats}:undefined);
   await reload();
  }catch(e){setError(errText(e));}finally{setBusy(false);}
 }
 if(!user||user.id===authorId)return <p className="community-caption">{followers} seguidores</p>;
 return <div className="community-follow-box"><div className="community-row"><span>{followers} seguidores</span><button type="button" disabled={busy} onClick={()=>void update(!following)}>{following?"✓ Seguindo":"Seguir autor"}</button></div>
 {following&&<><p>Novas publicações deste autor:</p><label className="community-inline"><input type="checkbox" checked={all} onChange={e=>void update(true,e.target.checked,e.target.checked?[]:categories)}/>Todas as categorias</label><div className="community-check-grid">{categories.map(cat=><label className="community-inline" key={cat}><input type="checkbox" checked={all||selected.includes(cat)} onChange={e=>{
 const next=all?categories.filter(c=>c!==cat):e.target.checked?[...selected,cat]:selected.filter(c=>c!==cat);
 void update(true,next.length===categories.length,next.length===categories.length?[]:next);
 }}/>{cat}</label>)}</div></>}
 {error&&<p role="alert" className="community-error">{error}</p>}</div>;
}
export function CommunityWatch({id,namespace}:{id:string;namespace:Namespace}){
 const {user}=useAuthUser();
 const [watching,setWatching]=useState(false),[prefs,setPrefs]=useState({on_release:true,on_security:true,on_support:true,on_discussion:false,on_request:false});
 const [error,setError]=useState(""),[busy,setBusy]=useState(false);
 const reload=useCallback(async()=>{
  if(!user)return;
  const result=await api(root(namespace)+"/watches/"+id);setWatching(Boolean(result.watching));
  if(result.preferences)setPrefs(result.preferences as typeof prefs);
 },[id,namespace,user]);
 useEffect(()=>{void reload().catch(e=>setError(errText(e)));},[reload]);
 async function save(active:boolean,next=prefs){
  setBusy(true);setError("");
  try{
   await api(root(namespace)+"/watches",active?"PUT":"DELETE",{submission_id:id,...next});
   setWatching(active);setPrefs(next);
  }catch(e){setError(errText(e));}finally{setBusy(false);}
 }
 if(!user)return <p className="community-caption">Entre para acompanhar atualizações desta publicação.</p>;
 return <div className="community-watch"><button disabled={busy} type="button" onClick={()=>void save(!watching)}>{watching?"✓ Acompanhando · parar":"Acompanhar publicação"}</button>
 {watching&&<div className="community-check-grid">{([
  ["on_release","Novas versões"],["on_security","Alertas de segurança"],["on_support","Status de suporte"],
  ["on_discussion","Novas discussões"],["on_request","Novos pedidos"]
 ] as Array<[keyof typeof prefs,string]>).map(([key,text])=><label className="community-inline" key={key}><input type="checkbox" checked={prefs[key]} onChange={e=>void save(true,{...prefs,[key]:e.target.checked})}/>{text}</label>)}</div>}
 {error&&<p role="alert" className="community-error">{error}</p>}</div>;
}
export function CommunitySupport({id,namespace,ownerId,status}:{id:string;namespace:Namespace;ownerId:string;status:string}){
 const {user}=useAuthUser(),[current,setCurrent]=useState(status),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{setCurrent(status);},[status]);
 return <div className="community-support"><strong>Manutenção: {label[current]??current}</strong>{user?.id===ownerId&&<label>Declarar suporte<select disabled={busy} value={current} onChange={async e=>{
  setBusy(true);setError("");
  try{await api(root(namespace)+"/support/"+id,"PATCH",{status:e.target.value});setCurrent(e.target.value);}
  catch(err){setError(errText(err));}finally{setBusy(false);}
 }}>{supportStates.map(s=><option key={s} value={s}>{label[s]}</option>)}</select></label>}{error&&<p role="alert" className="community-error">{error}</p>}</div>;
}
export function CommunityThreads({id,namespace,kind,group}:{id:string;namespace:Namespace;kind:"discussion"|"request";group?:string}){
 const {user}=useAuthUser();
 const [rows,setRows]=useState<Thread[]>([]),[title,setTitle]=useState(""),[body,setBody]=useState(""),[filter,setFilter]=useState("all");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const section=kind==="request"?"pedidos":"discussoes";
 const chosen=group??"pendentes";
 const fetchThreads=useCallback(async()=>{
  const search=new URLSearchParams({kind,...(kind==="request"?{group:chosen}:filter==="all"?{}:{status:filter})});
  const data=await api(root(namespace)+"/threads/"+id+"?"+search.toString());
  setRows((data.results??[]) as Thread[]);
 },[namespace,id,kind,chosen,filter]);
 useEffect(()=>{void fetchThreads().catch(e=>setError(errText(e)));},[fetchThreads]);
 async function create(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   await api(root(namespace)+"/threads","POST",{submission_id:id,kind,title,body});
   setTitle("");setBody("");setMessage(kind==="request"?"Pedido criado como não visto.":"Discussão aberta.");
   await fetchThreads();
  }catch(err){setError(errText(err));}finally{setBusy(false);}
 }
 async function vote(threadId:string,active:boolean){
  try{await api(root(namespace)+"/request-votes",active?"PUT":"DELETE",{thread_id:threadId});await fetchThreads();}
  catch(err){setError(errText(err));}
 }
 return <section className="community-section"><CommunityNavigation id={id} namespace={namespace} active={section}/><h1>{kind==="request"?"Pedidos":"Discussões"}</h1>
 {kind==="request"?<nav className="community-subtabs">{Object.keys(groupNames).map(g=><Link key={g} className={chosen===g?"selected":""} href={actionUrl(id,"pedidos/"+g,namespace)}>{groupNames[g]}</Link>)}</nav>:<div className="community-actions"><label>Estado<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todas</option><option value="open">Abertas</option><option value="closed">Fechadas</option></select></label></div>}
 <p>{kind==="request"?"Os estados relacionados compartilham a mesma página: o indicador muda conforme o autor processa o pedido.":"Discussões abertas permitem respostas; o autor pode fechá-las."}</p>
 {error&&<p className="community-error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 <div className="community-thread-list">{rows.map(thread=><article key={thread.id} className="community-card"><div className="community-row"><span className="community-status">{label[thread.status]??thread.status}</span><small>{new Date(thread.created_at).toLocaleDateString("pt-BR")}</small></div><h2><Link href={actionUrl(id,"topicos/"+thread.id,namespace)}>{thread.title}</Link></h2><p>{thread.body}</p><p>Por {thread.author?<Link href={"/perfil/"+thread.author.username}>{thread.author.display_name}</Link>:"Comunidade"}</p>{kind==="request"&&<div className="community-row"><span>▲ {thread.votes??0} apoios</span><button disabled={!user} onClick={()=>void vote(thread.id,true)}>Apoiar</button><button disabled={!user} onClick={()=>void vote(thread.id,false)}>Remover apoio</button></div>}</article>)}</div>
 {!rows.length&&<p>Nenhum {kind==="request"?"pedido":"tópico"} nesta categoria.</p>}
 {(kind==="discussion"||chosen==="pendentes")&&<form className="community-form" onSubmit={e=>void create(e)}><h2>{kind==="request"?"Criar pedido":"Iniciar discussão"}</h2><FloatingField label="Título" required minLength={5} maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/><FloatingNote label="Descrição" required minLength={10} maxLength={5000} value={body} onChange={e=>setBody(e.target.value)}/><button disabled={!user||busy} type="submit">Publicar {kind==="request"?"pedido":"discussão"}</button></form>}
 </section>;
}
export function CommunityThread({id,threadId,namespace}:{id:string;threadId:string;namespace:Namespace}){
 const {user}=useAuthUser(),[thread,setThread]=useState<Thread|null>(null),[entry,setEntry]=useState<Entry|null>(null),[replies,setReplies]=useState<Reply[]>([]),[reply,setReply]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const refresh=useCallback(async()=>{
  const [detail,publication]=await Promise.all([api(root(namespace)+"/thread/"+threadId),api(root(namespace)+"/submissions/"+id)]);
  let current=detail.thread as Thread;
  const parent=publication.entry as Entry;
  if(current.kind==="request"&&current.status==="unseen"&&user?.id===parent.owner_id){
   try{await api(root(namespace)+"/thread/"+threadId+"/seen","POST");current={...current,status:"seen"};}
   catch(e){setError(errText(e));}
  }
  setThread(current);setReplies(detail.replies as Reply[]);setEntry(parent);
 },[namespace,threadId,id,user?.id]);
 useEffect(()=>{void refresh().catch(e=>setError(errText(e)));},[refresh]);
 async function changeStatus(status:string){
  setBusy(true);setError("");
  try{await api(root(namespace)+"/thread/"+threadId,"PATCH",{status});await refresh();}
  catch(e){setError(errText(e));}finally{setBusy(false);}
 }
 async function sendReply(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");
  try{await api(root(namespace)+"/thread-replies","POST",{thread_id:threadId,body:reply});setReply("");await refresh();}
  catch(e){setError(errText(e));}finally{setBusy(false);}
 }
 return <section className="community-section"><CommunityNavigation id={id} namespace={namespace} active={thread?.kind==="request"?"pedidos":"discussoes"}/>{error&&<p role="alert" className="community-error">{error}</p>}
 {!thread?<p>Carregando tópico...</p>:<><div className="community-row"><span className="community-status">{label[thread.status]??thread.status}</span>{thread.kind==="request"&&<span>▲ {thread.votes??0} apoios</span>}</div><h1>{thread.title}</h1><p>{thread.body}</p><p>{thread.author?<Link href={"/perfil/"+thread.author.username}>{thread.author.display_name}</Link>:"Comunidade"} · {new Date(thread.created_at).toLocaleDateString("pt-BR")}</p>
 <Link href={thread.kind==="request"?actionUrl(id,"pedidos/"+requestGroup(thread.status),namespace):actionUrl(id,"discussoes",namespace)}>Voltar para {thread.kind==="request"?"pedidos":"discussões"}</Link>
 {(user?.id===entry?.owner_id||thread.kind==="discussion"&&user?.id===thread.author_id)&&<label className="community-status-control">Status<select disabled={busy} value={thread.status} onChange={e=>void changeStatus(e.target.value)}>{(thread.kind==="request"?requestStates:["open","closed"]).map(s=><option key={s} value={s}>{label[s]}</option>)}</select></label>}
 {thread.kind==="request"&&user?.id===entry?.owner_id&&<button type="button" disabled={busy} onClick={async()=>{try{await api(root(namespace)+"/roadmap/from-request","POST",{resource_key:"community:"+id,thread_id:threadId});window.location.assign(actionUrl(id,"roadmap",namespace));}catch(e){setError(errText(e));}}}>Adicionar pedido ao roadmap</button>}
 <h2>Respostas</h2><div className="community-thread-list">{replies.map(r=><article key={r.id} className="community-comment"><p>{r.body}</p><small>{r.author?<Link href={"/perfil/"+r.author.username}>{r.author.display_name}</Link>:"Comunidade"} · {new Date(r.created_at).toLocaleDateString("pt-BR")}</small>{thread.kind==="discussion"&&user?.id===entry?.owner_id&&<button type="button" disabled={busy} onClick={async()=>{try{await api(root(namespace)+"/faq/from-discussion","POST",{resource_key:"community:"+id,thread_id:threadId,reply_id:r.id});window.location.assign(actionUrl(id,"faq",namespace));}catch(e){setError(errText(e));}}}>Converter resposta em FAQ</button>}</article>)}</div>
 {!(thread.kind==="discussion"&&thread.status==="closed")&&<form className="community-form" onSubmit={e=>void sendReply(e)}><FloatingNote label="Responder" required minLength={2} maxLength={3000} value={reply} onChange={e=>setReply(e.target.value)}/><button disabled={!user||busy}>Enviar resposta</button></form>}</>}
 </section>;
}
export function CommunityVersions({id,namespace}:{id:string;namespace:Namespace}){
 const {user}=useAuthUser(),[entry,setEntry]=useState<Entry|null>(null),[versions,setVersions]=useState<Version[]>([]),[version,setVersion]=useState(""),[changelog,setChangelog]=useState(""),[files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const refresh=useCallback(async()=>{
  const [detail,releases]=await Promise.all([api(root(namespace)+"/submissions/"+id),api(root(namespace)+"/versions/"+id)]);
  setEntry(detail.entry as Entry);setVersions((releases.results??[]) as Version[]);
 },[id,namespace]);
 useEffect(()=>{void refresh().catch(e=>setError(errText(e)));},[refresh]);
 async function publish(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   if(files.reduce((s,f)=>s+f.size,0)>1_500_000)throw new Error("Pacote maior que o limite do antivírus de 1,5 MB.");
   const uploaded=[];for(const f of files)uploaded.push(await encodeFile(f));
   const data=await api(root(namespace)+"/versions","POST",{submission_id:id,version,changelog,files:uploaded});
   setMessage("Nova versão: "+String(data.status)+". "+String(data.message??""));
   setFiles([]);setVersion("");setChangelog("");await refresh();
  }catch(e){setError(errText(e));}finally{setBusy(false);}
 }
 async function download(release:string,path:string){
  try{const params=new URLSearchParams({version:release,path});const result=await api(root(namespace)+"/versions/"+id+"/download?"+params.toString());window.open(String(result.url),"_blank","noopener,noreferrer");}
  catch(e){setError(errText(e));}
 }
 return <section className="community-section"><CommunityNavigation id={id} namespace={namespace} active="versoes"/><h1>Histórico de versões</h1><p>Arquivos e changelogs de versões aprovadas. Cada lançamento exige nova auditoria; a aprovação anterior não é herdada.</p>{error&&<p className="community-error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 {versions.map(v=><article className="community-card community-version" key={v.id}><div className="community-row"><strong>{v.version} {entry?.version===v.version?"· Atual":""} {v.status!=="approved"?"· "+(v.status==="review"?"Aguardando aprovação":"Bloqueada"):""}</strong><span>{v.published_at?new Date(v.published_at).toLocaleDateString("pt-BR"):""}</span></div><p>{v.changelog}</p>{v.status==="approved"&&<div className="community-version-files">{v.file_manifest.map(f=><button key={f.path} type="button" onClick={()=>void download(v.version,f.path)}>{f.path} · {f.bytes} bytes</button>)}</div>}</article>)}
 {user?.id===entry?.owner_id&&<form className="community-form" onSubmit={e=>void publish(e)}><h2>Publicar nova versão</h2><FloatingField label="Versão" required maxLength={40} value={version} onChange={e=>setVersion(e.target.value)} placeholder="2.0.0"/><FloatingNote label="O que mudou?" required minLength={10} maxLength={4000} value={changelog} onChange={e=>setChangelog(e.target.value)}/><label>Arquivos atualizados<input type="file" required multiple onChange={e=>setFiles(Array.from(e.target.files??[]))}/></label><small>Até 1 MB por arquivo, limite total do scanner 1,5 MB. Sem antivírus clean, o lançamento permanece privado.</small><button type="submit" disabled={busy||!files.length}>Enviar e auditar versão</button></form>}
 </section>;
}
export function CommunityNotifications(){
 const {user}=useAuthUser(),[rows,setRows]=useState<Notify[]>([]),[unread,setUnread]=useState(0),[error,setError]=useState("");
 const refresh=useCallback(async()=>{
  if(!user)return;
  const data=await api("/api/v1/community/notifications");setRows((data.results??[]) as Notify[]);setUnread(Number(data.unread??0));
 },[user]);
 useEffect(()=>{
  if(!user)return;
  void refresh().catch(e=>setError(errText(e)));
  const client=supabaseBrowser();
  const realtime=client.channel("community-notifications-"+user.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"community_notifications",filter:"recipient_id=eq."+user.id},()=>void refresh()).subscribe();
  const ticker=setInterval(()=>void refresh(),45000);
  return()=>{clearInterval(ticker);void client.removeChannel(realtime);};
 },[user,refresh]);
 async function mark(id?:string){
  setError("");
  try{await api("/api/v1/community/notifications/"+(id??"read-all"),id?"PATCH":"POST");await refresh();}
  catch(e){setError(errText(e));}
 }
 return <section className="community-section"><h1>Notificações</h1><div className="community-row"><p>{unread} não lida(s)</p><button onClick={()=>void mark()} disabled={!unread}>Marcar todas como lidas</button></div>{!user&&<p>Entre para receber e gerenciar notificações.</p>}{error&&<p className="community-error" role="alert">{error}</p>}
 <div className="community-thread-list">{rows.map(n=><article key={n.id} className={"community-card "+(!n.read_at?"community-unread":"")}><div className="community-row"><strong>{n.title}</strong><small>{new Date(n.created_at).toLocaleString("pt-BR")}</small></div><p>{n.body}</p>{n.target_url?.startsWith("/")&&!n.target_url.startsWith("//")?<Link href={n.target_url}>Ver recurso lançado</Link>:n.submission_id&&<Link href={detailUrl(n.submission_id,n.namespace??"v3")}>Abrir publicação</Link>}{!n.read_at&&<button onClick={()=>void mark(n.id)}>Marcar como lida</button>}</article>)}</div>
 {user&&!rows.length&&<p>Nenhuma notificação por enquanto.</p>}</section>;
}

export function CommunityNotificationBell(){
 const {user}=useAuthUser(),[count,setCount]=useState(0);
 const refresh=useCallback(async()=>{
  if(!user)return;
  try{
   const result=await api("/api/v1/community/notifications?limit=1");
   setCount(Number(result.unread??0));
  }catch{setCount(0);}
 },[user]);
 useEffect(()=>{
  if(!user){setCount(0);return;}
  void refresh();
  const client=supabaseBrowser();
  const channel=client.channel("community-header-"+user.id).on("postgres_changes",
   {event:"INSERT",schema:"public",table:"community_notifications",filter:"recipient_id=eq."+user.id},
   ()=>void refresh()).subscribe();
  const interval=setInterval(()=>void refresh(),60000);
  return()=>{clearInterval(interval);void client.removeChannel(channel);};
 },[user,refresh]);
 return <Link href="/notificacoes" aria-label={"Notificações"+(count?" · "+count+" não lidas":"")} className="community-notifications-link"><Bell size={18}/>{count>0&&<span className="community-notifications-count">{count>99?"99+":count}</span>}</Link>;
}
