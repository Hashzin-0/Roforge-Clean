"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {publicationOptions,type PublicationOption} from "@/lib/community/publication-options";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {AuditReport} from "./audit-report";
import Image from "next/image";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {supabaseBrowser} from "@/lib/supabase/client";
import {communityApproved,efficacyLabel} from "@/lib/community/schema";
import {WishButton} from "@/components/catalog/wishlist-ui";
import {availabilityLabel,type Availability} from "@/lib/resource-lifecycle";
import {CommunityNavigation,CommunityFollow,CommunityWatch,CommunitySupport} from "@/components/community/community-social-ui";
import {ResourceConnections} from "@/components/community/resource-connections";
import {UsageActivityControl} from "@/components/security/usage-indicator";
import {CatalogCardFrame} from "@/components/catalog/catalog-card-frame";
import {ResourceSeals,ResourceSignals} from "@/components/catalog/resource-seals";
import {ReputationCard} from "@/components/security/security-center-ui";
type Metric={stars:number;hypes:number;review_count:number;efficacy:number;positive_reviews:number;negative_reviews:number};
type Entry={id:string;availability?:Availability;kind:string;slug:string;title:string;description:string;version:string;category:string;license:string;source_url?:string|null;status:string;audit_status?:string;roforge_verified:boolean;owner_id:string;support_status?:string;metrics?:Metric;published_at?:string;author?:{username:string;display_name:string;avatar_url?:string}|null;file_manifest?:Array<{path:string;bytes:number}>};
type Comment={id:string;user_id:string;body:string;sentiment:"positive"|"negative"|"neutral";created_at:string;author?:{username:string;display_name:string}};
type Review={id:string;user_id:string;rating:string;score:number;task_description:string;commentary:string;created_at:string;version:string;author?:{username:string;display_name:string}};
type Profile={id:string;username:string;display_name:string;avatar_url?:string|null;banner_url?:string|null;bio:string;links:Array<{label:string;url:string}>;created_at:string};
const namespaces=(kind:string)=>kind==="asset"?"v3.5":"v3";
async function api(url:string,method="GET",payload?:unknown){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 const res=await fetch(url,{method,cache:"no-store",headers:{
  ...(payload?{"Content-Type":"application/json"}:{}),...(session?{"Authorization":"Bearer "+session.access_token}:{})
 },...(payload?{body:JSON.stringify(payload)}:{})});
 const json:Record<string,unknown>=await res.json().catch(()=>({error:"INVALID_RESPONSE"}));
 if(!res.ok)throw new Error(String(json.error??("HTTP "+res.status)));
 return json;
}
function errorString(e:unknown){return e instanceof Error?e.message:"Não foi possível concluir a operação.";}
function fileToBase64(file:File):Promise<string>{
 return file.arrayBuffer().then(buffer=>{
  const bytes=new Uint8Array(buffer);let binary="";
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
 });
}
const isText=(name:string)=>/\.(md|mdx|txt|json|ya?ml|toml|xml|rbxmx|svg|csv|ini|cfg|conf|sh|bash|ps1|py|js|jsx|ts|tsx|lua|luau|sql|css|html)$/i.test(name);
function MetricSummary({metrics}:{metrics?:Metric}){
 const count=metrics?.review_count??0,score=metrics?.efficacy??0;
 return <div className="community-metrics"><span>★ {metrics?.stars??0} estrelas</span><span>↑ {metrics?.hypes??0} Hypes</span><span>{count} avaliações</span>{(metrics?.positive_reviews??0)>0&&<span className="community-review-polarity positive" title="Avaliações positivas" aria-label={`${metrics!.positive_reviews} avaliações positivas`}>▲ {metrics!.positive_reviews}</span>}{(metrics?.negative_reviews??0)>0&&<span className="community-review-polarity negative" title="Avaliações negativas" aria-label={`${metrics!.negative_reviews} avaliações negativas`}>▼ {metrics!.negative_reviews}</span>}<span>{count?score+"% · "+efficacyLabel(score,count):"Eficácia não avaliada"}</span></div>;
}
function Badges({entry}:{entry:Entry}){
 const count=entry.metrics?.review_count??0,score=entry.metrics?.efficacy??0;
 return <div className="community-badges"><span>{entry.version.startsWith("v")?entry.version:"v"+entry.version}</span><span>{({"active":"Suporte ativo","limited":"Suporte limitado","paused":"Em pausa","discontinued":"Descontinuado","one_off":"Versão única · sem suporte","unspecified":"Suporte não informado"} as Record<string,string>)[entry.support_status??"unspecified"]??"Não informado"}</span><span>{entry.status==="approved"?"Auditoria concluída":entry.status}</span>{entry.availability&&entry.availability!=="available"&&<span>{availabilityLabel(entry.availability)}</span>}{communityApproved(score,count)&&<span>✓ Aprovado pela comunidade</span>}{entry.roforge_verified&&<span>✓ Aprovado pelo Roforge</span>}</div>;
}
export function CommunityExplorer({initialKind}:{initialKind?:string}={}){
 const [kind,setKind]=useState(initialKind??"all"),[sort,setSort]=useState("hype"),[q,setQ]=useState("");
 const [entries,setEntries]=useState<Entry[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const [s,a]=await Promise.all(["v3","v3.5"].map(v=>api("/api/"+v+"/community/submissions?sort="+encodeURIComponent(sort)+"&limit=100&q="+encodeURIComponent(q))));
   const all=[...((s.results as Entry[])??[]),...((a.results as Entry[])??[])];
   all.sort((x,y)=>sort==="recent"?new Date(y.published_at??0).getTime()-new Date(x.published_at??0).getTime():sort==="efficacy"?(y.metrics?.efficacy??0)-(x.metrics?.efficacy??0):(y.metrics?.hypes??0)-(x.metrics?.hypes??0));
   setEntries(kind==="all"?all:all.filter(e=>e.kind===kind));
  }catch(e){setError(errorString(e));}finally{setLoading(false);}
 },[sort,q,kind]);
 useEffect(()=>{void load();},[load]);
 return <section className="community-section"><div className="community-actions"><input aria-label="Buscar contribuições" placeholder="Buscar Skills, Agents, Assets..." value={q} onChange={e=>setQ(e.target.value)}/><select disabled={!!initialKind} aria-label="Tipo" value={kind} onChange={e=>setKind(e.target.value)}>{["all","skill","agent","mcp","api","diretriz","vault","asset","plugin","template","script"].map(v=><option key={v} value={v}>{v==="all"?"Todas as categorias":v}</option>)}</select><select aria-label="Ordenar" value={sort} onChange={e=>setSort(e.target.value)}><option value="hype">Top Hype</option><option value="recent">Recentes</option><option value="efficacy">Eficácia</option></select><Link className="community-primary" href="/catalogo/comunidade/enviar">Enviar contribuição</Link></div>
 {loading&&<p>Carregando contribuições...</p>}{error&&<p role="alert" className="community-error">{error}</p>}
 {!loading&&!error&&<div className="community-grid">{entries.map(entry=>{
  const href="/catalogo/comunidade/"+entry.id+"?namespace="+namespaces(entry.kind);
  return <CatalogCardFrame key={entry.id} href={href} presentation={{author:entry.author?.display_name,authorUrl:entry.author?"/perfil/"+encodeURIComponent(entry.author.username):undefined,avatarUrl:entry.author?.avatar_url,tags:[entry.kind,entry.category]}} seals={<ResourceSeals origin="community" availability={entry.availability} verified={entry.roforge_verified}/>}>
   <div className="community-row"><span className="community-kind">{entry.kind.toUpperCase()}</span><Badges entry={entry}/></div>
   <h2><Link href={href}>{entry.title}</Link></h2><p>{entry.description}</p>
   <ResourceSignals href={href} resourceKey={"community:"+entry.id} metrics={entry.metrics} submissionId={entry.id} namespace={namespaces(entry.kind)} available={!entry.availability||entry.availability==="available"}/>
   <Link className="community-small-link" href={href}>Ver contribuição</Link>
  </CatalogCardFrame>;
 })}</div>}
 {!loading&&!error&&!entries.length&&<p>Nenhuma contribuição pública encontrada. <Link href="/catalogo/comunidade/enviar">Enviar a primeira contribuição</Link></p>}</section>;
}
export function CommunitySubmit(){
 const {user}=useAuthUser();
 const [kind,setKind]=useState("skill"),[availability,setAvailability]=useState<Availability>("available"),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[category,setCategory]=useState("Geral"),[version,setVersion]=useState("1.0.0"),[license,setLicense]=useState("unspecified"),[source,setSource]=useState(""),[support,setSupport]=useState("unspecified");
 const [endpoint,setEndpoint]=useState(""),[mcpMode,setMcpMode]=useState<"url"|"files">("url");
 const [files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[result,setResult]=useState<{id:string;status:string;report:unknown}|null>(null);
 useEffect(()=>{const k=new URLSearchParams(window.location.search).get("kind");if(k&&["skill","agent","mcp","api","diretriz","vault","asset","plugin","template","script"].includes(k))setKind(k);},[]);
 async function submit(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setResult(null);
  try{
   if(!user)throw new Error("Entre com Google antes de enviar uma contribuição.");
   const uploads=[];
   if(kind==="mcp"&&mcpMode==="url"&&!endpoint.trim())throw new Error("Informe a URL HTTPS do servidor MCP.");
   for(const file of files){
    if(file.size>1_000_000)throw new Error("Arquivo maior que 1 MB. Separe o pacote em lotes menores.");
    const path=file.webkitRelativePath||file.name;
    if(/\.rbxmx$/i.test(file.name))uploads.push({path,content:new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer())});
    else if(isText(file.name))uploads.push({path,content:await file.text()});
    else uploads.push({path,content:await fileToBase64(file),encoding:"base64",mediaType:file.type||"application/octet-stream"});
   }
   const r=await api("/api/"+namespaces(kind)+"/community/submissions","POST",{kind,title,description,category,version,license,source_url:source||null,tags:[],files:uploads,...(kind==="mcp"&&mcpMode==="url"?{endpoint_url:endpoint.trim()}:{}),support_status:support,availability});
   setResult({id:String(r.id),status:String(r.status),report:{audit_status:r.audit_status,format:r.format,antivirus:r.antivirus,findings:r.findings}});
  }catch(err){setError(errorString(err));}finally{setBusy(false);}
 }
 return <section className="community-section"><h1>Enviar contribuição</h1><p>Skills, Agents, MCPs e Assets passam automaticamente pela auditoria de segurança. Conteúdos inconclusivos permanecem privados, sem publicação.</p><form onSubmit={e=>void submit(e)} className="community-form"><label>Tipo<select value={kind} onChange={e=>{setKind(e.target.value);setFiles([]);setError("");setResult(null);}}>{["skill","agent","mcp","api","diretriz","vault","asset","plugin","template","script"].map(v=><option key={v}>{v}</option>)}</select></label><FloatingField label="Nome" required minLength={3} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/><small>O endereço é gerado automaticamente a partir do nome; acentos e caracteres especiais são normalizados.</small><FloatingNote label="Descrição" required minLength={10} rows={4} value={description} onChange={e=>setDescription(e.target.value)}/><div className="community-two"><FloatingField label="Categoria" value={category} onChange={e=>setCategory(e.target.value)}/><FloatingField label="Versão" value={version} onChange={e=>setVersion(e.target.value)}/></div><div className="community-two"><FloatingField label="Licença" value={license} onChange={e=>setLicense(e.target.value)}/><FloatingField label="Fonte original (opcional)" type="url" placeholder="https://" value={source} onChange={e=>setSource(e.target.value)}/></div><label>Disponibilidade<select value={availability} onChange={e=>setAvailability(e.target.value as Availability)}><option value="available">Disponível após auditoria</option><option value="development">Em desenvolvimento</option><option value="soon">Em breve</option></select></label><label>Suporte e futuras atualizações<select value={support} onChange={e=>setSupport(e.target.value)}><option value="active">Suporte ativo</option><option value="limited">Suporte limitado</option><option value="paused">Em pausa</option><option value="discontinued">Descontinuado</option><option value="one_off">Versão única · sem suporte</option><option value="unspecified">Ainda não informado</option></select></label><p>{publicationOptions[kind as PublicationOption]?.hint}</p>
 {kind==="mcp"&&<label>Forma de envio<select value={mcpMode} onChange={e=>{setMcpMode(e.target.value as "url"|"files");setFiles([]);}}><option value="url">URL do servidor</option><option value="files">Configuração em arquivo</option></select></label>}
 {kind==="mcp"&&mcpMode==="url"?<label>URL HTTPS do MCP<input type="url" required placeholder="https://servidor.exemplo/mcp" value={endpoint} onChange={e=>setEndpoint(e.target.value)}/><small>A URL é cadastrada como referência. O servidor remoto não é executado durante a auditoria.</small></label>:
 <div key={kind}><label>Arquivos do pacote<input type="file" multiple accept={publicationOptions[kind as PublicationOption]?.accept} onChange={e=>setFiles(Array.from(e.target.files??[]))}/></label>
 {["skill","agent","vault","plugin"].includes(kind)&&<label>Ou selecione uma pasta<input type="file" multiple ref={el=>{if(el)el.setAttribute("webkitdirectory","");}} onChange={e=>setFiles(Array.from(e.target.files??[]))}/></label>}
 <small>{files.length} arquivo(s). Até 1 MB por arquivo e 1,5 MB por pacote.</small></div>}<button className="community-primary" type="submit" disabled={busy||!user||(kind==="mcp"&&mcpMode==="url"?!endpoint.trim():!files.length)}>{busy?"Auditando e enviando...":"Enviar e auditar"}</button>{!user&&<p>Faça login pelo botão no cabeçalho para publicar.</p>}{error&&<p role="alert" className="community-error">{error}</p>}{result&&<><p role="status">Envio registrado. Estado: <strong>{result.status}</strong>. <Link href={"/catalogo/comunidade/"+result.id+"?namespace="+namespaces(kind)}>Ver submissão</Link>.</p><AuditReport report={result.report}/></>}</form></section>;
}
const ratings=[{value:"excellent",label:"Excelente — cumpriu integralmente"},{value:"good",label:"Bom — cumpriu quase tudo"},{value:"regular",label:"Regular — parcialmente"},{value:"bad",label:"Ruim — falhas importantes"},{value:"terrible",label:"Péssimo — não cumpriu"}];
export function CommunityDetail({id,namespace}:{id:string;namespace:"v3"|"v3.5"}){
 const {user}=useAuthUser();
 const [entry,setEntry]=useState<Entry|null>(null),[metrics,setMetrics]=useState<Metric|undefined>(undefined),[comments,setComments]=useState<Comment[]>([]),[reviews,setReviews]=useState<Review[]>([]);
 const [comment,setComment]=useState(""),[commentFilter,setCommentFilter]=useState("all"),[sentiment,setSentiment]=useState("neutral"),[rating,setRating]=useState("excellent"),[task,setTask]=useState(""),[commentary,setCommentary]=useState(""),[before,setBefore]=useState<File|null>(null),[after,setAfter]=useState<File|null>(null);
 const [message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [reviewFilter,setReviewFilter]=useState<"all"|"positive"|"negative">("all");
 useEffect(()=>{
  const read=()=>setReviewFilter(location.hash==="#avaliacoes-positivas"?"positive":location.hash==="#avaliacoes-negativas"?"negative":"all");
  read();window.addEventListener("hashchange",read);window.addEventListener("popstate",read);
  return()=>{window.removeEventListener("hashchange",read);window.removeEventListener("popstate",read);};
 },[]);
 const root="/api/"+namespace+"/community";
 const load=useCallback(async()=>{
  try{
   const detail=await api(root+"/submissions/"+id);
   const e=detail.entry as Entry;setEntry(e);setMetrics(e.metrics);
   if(e.status==="approved"){
    const [c,r]=await Promise.all([api(root+"/comments/"+id),api(root+"/reviews/"+id)]);
    setComments((c.results??[]) as Comment[]);setReviews((r.results??[]) as Review[]);
   }
  }catch(err){setError(errorString(err));}
 },[id,root]);
 useEffect(()=>{void load();},[load]);
 async function action(path:string,method:string,payload?:unknown){
  setBusy(true);setError("");setMessage("");
  try{await api(root+path,method,payload);setMessage("Operação registrada.");await load();}
  catch(e){setError(errorString(e));}finally{setBusy(false);}
 }
 async function sendReview(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   if(!before||!after)throw new Error("Envie uma evidência de uso e uma do resultado.");
   const convert=async(file:File)=>{
    if(file.size>1_500_000)throw new Error("Evidência maior que 1,5 MB.");
    if(!["image/png","image/jpeg","video/mp4"].includes(file.type))throw new Error("Evidência deve ser PNG, JPG ou MP4.");
    return {name:file.name,mediaType:file.type,content:await fileToBase64(file)};
   };
   const a=await convert(before),b=await convert(after);
   const response=await api(root+"/reviews","POST",{submission_id:id,rating,task_description:task,commentary,before:a,after:b});
   setMessage(String(response.message??"Avaliação enviada para verificação."));setTask("");setCommentary("");setBefore(null);setAfter(null);await load();
  }catch(err){setError(errorString(err));}finally{setBusy(false);}
 }
 async function evidence(reviewId:string,stage:string){
  try{const result=await api(root+"/review-evidence/"+reviewId+"?stage="+stage);window.open(String(result.url),"_blank","noopener,noreferrer");}
  catch(err){setError(errorString(err));}
 }
 return <section className="community-section"><CommunityNavigation id={id} namespace={namespace} active="geral"/>{error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}{!entry?<p>Carregando publicação...</p>:<><div className="community-row"><span className="community-kind">{entry.kind.toUpperCase()}</span><Badges entry={{...entry,metrics}}/></div><h1>{entry.title}</h1><p>{entry.description}</p><p>Versão {entry.version} · {entry.category} · Licença: {entry.license}</p>{entry.availability&&entry.availability!=="available"&&<div className="availability-notice"><strong>{availabilityLabel(entry.availability)}</strong><p>Download, avaliações e Hype indisponíveis até o lançamento.</p><WishButton resourceKey={"community:"+id} availability={entry.availability}/></div>}<p>Autor: {entry.author?<Link href={"/perfil/"+entry.author.username}>{entry.author.display_name}</Link>:"Autor cadastrado"}</p><MetricSummary metrics={metrics}/><UsageActivityControl resourceKey={"community:"+id}/><CommunitySupport id={id} namespace={namespace} ownerId={entry.owner_id} status={entry.support_status??"unspecified"}/><CommunityWatch id={id} namespace={namespace}/><CommunityFollow authorId={entry.owner_id}/><ResourceConnections resourceKey={"community:"+id} namespace={namespace} ownerId={entry.owner_id} full={false}/>{entry.status==="approved"&&(entry.availability??"available")==="available"&&<div className="community-actions"><button disabled={!user||busy} onClick={()=>void action("/reactions","PUT",{submission_id:id,kind:"star"})}>★ Dar estrela</button><button disabled={!user||busy} onClick={()=>void action("/reactions","PUT",{submission_id:id,kind:"hype"})}>↑ Dar Hype</button><button disabled={!user||busy} onClick={()=>void action("/reactions","DELETE",{submission_id:id,kind:"hype"})}>Remover Hype</button><button disabled={!user||busy} onClick={()=>void action("/reactions","DELETE",{submission_id:id,kind:"star"})}>Remover estrela</button></div>}{entry.source_url&&<p><a href={entry.source_url} target="_blank" rel="noopener noreferrer">Fonte original</a></p>}{entry.file_manifest&&(entry.availability??"available")==="available"&&entry.file_manifest.length>0&&<section><h2>Pacote</h2>{entry.status==="blocked"?<p>Pacote bloqueado pela auditoria.</p>:<ul>{entry.file_manifest.map(f=><li key={f.path}><button onClick={async()=>{try{const r=await api(root+"/submissions/"+id+"/files?path="+encodeURIComponent(f.path));window.open(String(r.url),"_blank","noopener,noreferrer");}catch(e){setError(errorString(e));}}}>{f.path} ({f.bytes} bytes)</button></li>)}</ul>}</section>}{entry.status==="approved"&&(entry.availability??"available")==="available"&&<><section id="comentarios"><h2>Comentários ({comments.length})</h2><label>Filtrar comentários<select value={commentFilter} onChange={e=>setCommentFilter(e.target.value)}><option value="all">Todos</option><option value="positive">Positivos</option><option value="negative">Negativos</option></select></label>{comments.filter(c=>commentFilter==="all"||c.sentiment===commentFilter).map(c=><article className="community-comment" key={c.id}><small>{new Date(c.created_at).toLocaleDateString("pt-BR")} · {c.sentiment==="positive"?"Positivo":c.sentiment==="negative"?"Negativo":"Neutro"} · {c.author?<Link href={"/perfil/"+c.author.username}>{c.author.display_name}</Link>:"Comunidade"}</small><p>{c.body}</p></article>)}<form className="community-form" onSubmit={e=>{e.preventDefault();void action("/comments","POST",{submission_id:id,body:comment,sentiment}).then(()=>setComment(""));}}><FloatingNote label="Comentar" required minLength={2} value={comment} onChange={e=>setComment(e.target.value)}/><label>Classificação do comentário<select value={sentiment} onChange={e=>setSentiment(e.target.value)}><option value="positive">Positivo</option><option value="negative">Negativo</option><option value="neutral">Neutro</option></select></label><button disabled={!user||busy}>Publicar comentário</button></form></section><section id="avaliacoes"><span id="avaliacoes-positivas"/><span id="avaliacoes-negativas"/><h2>Avaliações com evidências</h2>
 <div className="rf-review-filters" aria-label="Filtrar avaliações">{(["all","positive","negative"] as const).map((v)=><button type="button" key={v} aria-pressed={reviewFilter===v} onClick={()=>setReviewFilter(v)}>{v==="all"?"Todas":v==="positive"?"Positivas":"Negativas"}</button>)}</div><p>Somente avaliações verificadas contam para o índice de eficácia. Avaliações pendentes não alteram a porcentagem.</p>{reviews.filter(r=>reviewFilter==="all"||(reviewFilter==="positive"?r.score>=80:r.score<=25)).map(r=><article className="community-comment" key={r.id}><strong>{r.score}% — {ratings.find(v=>v.value===r.rating)?.label??r.rating}</strong>{r.author&&<p>Por <Link href={"/perfil/"+r.author.username}>{r.author.display_name}</Link></p>}<p><b>Tarefa:</b> {r.task_description}</p><p>{r.commentary}</p><button type="button" onClick={()=>void evidence(r.id,"before")}>Ver Skill em uso</button><button type="button" onClick={()=>void evidence(r.id,"after")}>Ver resultado</button></article>)}<form className="community-form" onSubmit={e=>void sendReview(e)}><h3>Avaliar resultado real</h3><label>Classificação<select value={rating} onChange={e=>setRating(e.target.value)}>{ratings.map(r=><option key={r.value} value={r.value}>{r.label}</option>)}</select></label><FloatingNote label="O que você pediu à Skill?" required minLength={10} value={task} onChange={e=>setTask(e.target.value)}/><FloatingNote label="O que funcionou ou falhou?" required minLength={10} value={commentary} onChange={e=>setCommentary(e.target.value)}/><label>Print ou vídeo da Skill sendo utilizada (nome visível)<input type="file" required accept="image/png,image/jpeg,video/mp4" onChange={e=>setBefore(e.target.files?.[0]??null)}/></label><label>Print ou vídeo do resultado real<input type="file" required accept="image/png,image/jpeg,video/mp4" onChange={e=>setAfter(e.target.files?.[0]??null)}/></label><small>Verificação de antivírus obrigatória; evidências entram em revisão humana antes de influenciar o índice.</small><button disabled={!user||busy}>{busy?"Validando...":"Enviar avaliação e provas"}</button></form></section><section><h2>Denunciar</h2><button type="button" disabled={!user||busy} onClick={()=>{const reason=window.prompt("Descreva a irregularidade (mínimo de 10 caracteres):");if(reason)void action("/reports","POST",{submission_id:id,reason});}}>Denunciar conteúdo</button></section></>}</>}</section>;
}
export function CommunityProfile({username}:{username:string}){
 const {user}=useAuthUser();
 const [profile,setProfile]=useState<Profile|null>(null),[entries,setEntries]=useState<Entry[]>([]),[error,setError]=useState(""),[editing,setEditing]=useState(false),[bio,setBio]=useState(""),[displayName,setDisplayName]=useState(""),[usernameDraft,setUsernameDraft]=useState("");
 const [links,setLinks]=useState<Array<{label:string;url:string}>>([]);
 const [banner,setBanner]=useState("");
 useEffect(()=>{
  let cancelled=false;
  void api("/api/v1/community/profiles/"+encodeURIComponent(username)).then(result=>{
   if(cancelled)return;
   const p=result.profile as Profile;
   if(username==="me"&&p?.username){window.location.replace("/perfil/"+p.username);return;}
   setProfile(p);setEntries((result.publications??[]) as Entry[]);setBio(p.bio??"");setDisplayName(p.display_name??"");setUsernameDraft(p.username??"");setLinks(p.links??[]);setBanner(p.banner_url??"");
  }).catch(e=>{if(!cancelled)setError(errorString(e));});
  return()=>{cancelled=true;};
 },[username]);
 async function save(e:FormEvent){
  e.preventDefault();setError("");
  try{await api("/api/v1/community/profiles/me","PATCH",{bio,display_name:displayName,username:usernameDraft,links,banner_url:banner||null});window.location.assign("/perfil/"+usernameDraft);}
  catch(err){setError(errorString(err));}
 }
 return <section className="community-section">{error&&<p className="community-error" role="alert">{error}</p>}{!profile?<p>Carregando perfil...</p>:<><div className="community-profile-banner">{profile.banner_url&&<Image unoptimized width={480} height={270} alt="" src={profile.banner_url}/>}</div><div className="community-profile-heading">{profile.avatar_url&&<Image unoptimized width={96} height={96} className="community-profile-avatar" src={profile.avatar_url} alt={"Avatar de "+profile.display_name}/>}<div><h1>{profile.display_name}</h1><p>@{profile.username}</p></div></div><CommunityFollow authorId={profile.id}/><ReputationCard userId={profile.id}/><p>{profile.bio}</p><div className="community-actions">{(profile.links??[]).filter(l=>l.url.startsWith("https://")).map(l=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</div>{user?.id===profile.id&&<button onClick={()=>setEditing(v=>!v)}>Editar perfil</button>}{editing&&<form className="community-form" onSubmit={e=>void save(e)}><FloatingField label="Nome" value={displayName} onChange={e=>setDisplayName(e.target.value)}/><FloatingField label="Username" pattern="[a-z0-9][a-z0-9-]{2,31}" value={usernameDraft} onChange={e=>setUsernameDraft(e.target.value)}/><FloatingNote label="Bio" maxLength={1600} value={bio} onChange={e=>setBio(e.target.value)}/><FloatingField label="URL do banner (HTTPS)" type="url" placeholder="https://" value={banner} onChange={e=>setBanner(e.target.value)}/><h3>Projetos e portfólio</h3>{links.map((l,i)=><div className="community-two" key={i}><input aria-label="Nome do link" placeholder="Projeto" value={l.label} onChange={e=>setLinks(v=>v.map((x,j)=>j===i?{...x,label:e.target.value}:x))}/><input aria-label="URL do link" placeholder="https://" value={l.url} onChange={e=>setLinks(v=>v.map((x,j)=>j===i?{...x,url:e.target.value}:x))}/></div>)}<button type="button" onClick={()=>setLinks(v=>v.length<8?[...v,{label:"",url:""}]:v)}>Adicionar link</button><button className="community-primary">Salvar perfil</button></form>}<h2>Publicações no Roforge</h2><div className="community-grid">{entries.map(e=><article key={e.id} className="community-card"><span className="community-kind">{e.kind}</span><h3><Link href={"/catalogo/comunidade/"+e.id+"?namespace="+namespaces(e.kind)}>{e.title}</Link></h3><p>{e.description}</p></article>)}</div>{!entries.length&&<p>Este autor ainda não possui publicações aprovadas.</p>}</>}</section>;
}
