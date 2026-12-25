"use client";
import {ProfileInteractions} from "@/components/profile/profile-interactions";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import Image from "next/image";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {CommunityFollow} from "@/components/community/community-social-ui";
import {ProfilePublicationCarousels,type ProfilePublication} from "@/components/community/profile-publication-carousels";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";
import {UserRound,Layers3,Compass,Link2,BadgeCheck} from "lucide-react";
import {ReputationCard} from "@/components/security/security-center-ui";

type Profile={id:string|null;username:string;display_name:string;avatar_url:string|null;banner_url:string|null;bio:string;links:Array<{label:string;url:string}>;institutional:boolean;can_manage:boolean;roforge_owner_only:boolean;can_assign_admin:boolean;assigned_admin_id:string|null;assigned_admin_can_transfer:boolean;can_transfer:boolean};
type Payload={manageable_profiles?:Array<{slug:string;label:string}>;roadmap?:Array<{id:string;resource_key:string;title:string;status:string;progress:number;target_version:string}>;profile:Profile;publications:ProfilePublication[];admin_options:Array<{id:string;label:string}>};
function messageOf(value:unknown){return value instanceof Error?value.message:"Não foi possível carregar o perfil.";}
async function request(path:string,method="GET",body?:Record<string,unknown>){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 const headers:Record<string,string>={"Content-Type":"application/json"};
 if(session?.access_token)headers.Authorization="Bearer "+session.access_token;
 const response=await fetch(path,{method,headers,body:body?JSON.stringify(body):undefined,cache:"no-store"});
 const value=await response.json().catch(()=>({error:"Resposta inválida"}));
 if(!response.ok)throw new Error(String(value.error??"Falha ao acessar perfil"));
 return value;
}
export function AuthorProfile({username,manage=false}:{username:string;manage?:boolean}){
 const {user}=useAuthUser();
 const [managed,setManaged]=useState("");
 const [tab,setTab]=useState<"overview"|"publications">("overview");
 const [payload,setPayload]=useState<Payload|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[transferEmail,setTransferEmail]=useState("");
 const [name,setName]=useState(""),[bio,setBio]=useState(""),[avatar,setAvatar]=useState(""),[banner,setBanner]=useState(""),[assignedAdmin,setAssignedAdmin]=useState(""),[adminCanTransfer,setAdminCanTransfer]=useState(false);
 const [links,setLinks]=useState<Array<{label:string;url:string}>>([]);
 const refresh=useCallback(async()=>{
  const result=await request("/api/v1/community/profiles/"+encodeURIComponent(username)) as Payload;
  setPayload(result);setName(result.profile.display_name);setBio(result.profile.bio??"");setAvatar(result.profile.avatar_url??"");setBanner(result.profile.banner_url??"");setLinks(result.profile.links??[]);setAssignedAdmin(result.profile.assigned_admin_id??"");setAdminCanTransfer(result.profile.assigned_admin_can_transfer??false);
 },[username]);
 useEffect(()=>{let active=true;setPayload(null);setError("");setTab("overview");void request("/api/v1/community/profiles/"+encodeURIComponent(username)).then((result:Payload)=>{if(!active)return;setPayload(result);setName(result.profile.display_name);setBio(result.profile.bio??"");setAvatar(result.profile.avatar_url??"");setBanner(result.profile.banner_url??"");setLinks(result.profile.links??[]);setAssignedAdmin(result.profile.assigned_admin_id??"");setAdminCanTransfer(result.profile.assigned_admin_can_transfer??false);}).catch(e=>{if(active)setError(messageOf(e));});return()=>{active=false;};},[username,user?.id]);
 async function uploadImage(file:File,kind:"avatar"|"banner"){
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>3*1024*1024){setError("Selecione PNG, JPEG ou WebP de até 3 MB.");return;}
  setBusy(true);setError("");
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw new Error("Entre para enviar imagens.");
   const response=await fetch("/api/v1/community/profiles/"+encodeURIComponent(username)+"?kind="+kind,{
    method:"POST",headers:{Authorization:"Bearer "+session.access_token,"Content-Type":file.type},body:file
   });
   const result=await response.json();if(!response.ok)throw new Error(String(result.error??"Falha no envio"));
   if(kind==="avatar")setAvatar(result.url);else setBanner(result.url);
   setPayload(old=>old?{...old,profile:{...old.profile,[kind==="avatar"?"avatar_url":"banner_url"]:result.url}}:old);
  }catch(e){setError(messageOf(e));}finally{setBusy(false);}
 }
 async function save(event:FormEvent){
  event.preventDefault();if(!payload)return;setBusy(true);setError("");
  try{
   const body:Record<string,unknown>={display_name:name,bio,banner_url:banner||null,links};
   if(payload.profile.institutional)body.avatar_url=avatar||null;
   if(payload.profile.can_assign_admin){body.assigned_admin_id=assignedAdmin||null;body.assigned_admin_can_transfer=adminCanTransfer&&!!assignedAdmin;}
   if(transferEmail.trim())body.transfer_email=transferEmail.trim();
   const path=payload.profile.institutional?"/api/v1/community/profiles/"+encodeURIComponent(payload.profile.username):"/api/v1/community/profiles/me";
   await request(path,"PATCH",body);setTransferEmail("");await refresh();
  }catch(e){setError(messageOf(e));}finally{setBusy(false);}
 }
 if(username==="me"||manage){
  return <section className="community-section profile-stage profile-management"><ProfileInteractions/>
   {error&&<p role="alert" className="community-error">{error}</p>}
   {username==="me"&&payload&&!!payload.manageable_profiles?.length&&<label>Perfil administrado
    <select value={managed} onChange={e=>setManaged(e.target.value)}><option value="">Meu perfil pessoal</option>
     {payload.manageable_profiles.map(p=><option key={p.slug} value={p.slug}>{p.label}</option>)}
    </select></label>}
   {managed&&username==="me"?<AuthorProfile key={managed} username={managed} manage/>:!payload?<p>Carregando ferramentas…</p>:payload.profile.can_manage?<>
    <header><span className="profile-kicker">Administração</span><h1>{payload.profile.display_name}</h1>
     <Link className="profile-public-link" href={"/perfil/"+encodeURIComponent(payload.profile.username)}>Ver perfil público</Link></header>
    <section className="profile-edit community-form"><h2>Editar perfil</h2><form onSubmit={e=>void save(e)}>
    <label>Nome público<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Apresentação<textarea maxLength={1600} value={bio} onChange={e=>setBio(e.target.value)}/></label>
    <label>Avatar<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,"avatar");}}/></label>
    <label>Banner<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,"banner");}}/></label>
    <h3>Links públicos</h3>{links.map((item,index)=><div className="community-two" key={index}><input aria-label="Nome do link" maxLength={40} placeholder="Portfólio" value={item.label} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,label:e.target.value}:x))}/><input aria-label="URL do link" type="url" placeholder="https://" value={item.url} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,url:e.target.value}:x))}/><button type="button" onClick={()=>setLinks(items=>items.filter((_,i)=>i!==index))}>Remover link</button></div>)}
    
    <button type="button" onClick={()=>setLinks(items=>items.length<8?[...items,{label:"",url:""}]:items)}>Adicionar link</button>
    {payload.profile.can_assign_admin&&!payload.profile.roforge_owner_only&&<><label>Admin responsável por este perfil<select value={assignedAdmin} onChange={e=>setAssignedAdmin(e.target.value)}><option value="">Somente owners</option>{payload.admin_options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>{assignedAdmin&&<label className="admin-inline"><input type="checkbox" checked={adminCanTransfer} onChange={e=>setAdminCanTransfer(e.target.checked)}/> Permitir que este admin transfira a conta</label>}</>}
    {payload.profile.institutional&&!payload.profile.roforge_owner_only&&payload.profile.can_transfer&&<label>Transferir para o Gmail confirmado do autor<input type="email" autoComplete="email" placeholder="autor@gmail.com" value={transferEmail} onChange={e=>setTransferEmail(e.target.value)}/><small>A transferência só é concluída quando esse Gmail pertence a uma conta confirmada que já entrou no Roforge ao menos uma vez.</small></label>}
    <button type="button" onClick={()=>{if(window.confirm("Limpar apresentação, banner e links do rascunho? Salve para aplicar.")){setBio("");setBanner("");setLinks([]);}}}>Limpar dados públicos do rascunho</button>
    <button className="community-primary" disabled={busy}>{busy?"Salvando...":"Salvar alterações"}</button>
   </form></section>
    <section><h2>Publicações</h2><p>Gerencie os recursos na área de publicações da comunidade.</p>
     <Link className="profile-public-link" href="/catalogo/comunidade/enviar">Criar publicação</Link>
     <Link className="profile-public-link" href="/catalogo/comunidade">Abrir comunidade</Link></section>
   </>:<p role="alert">Você não pode administrar este perfil.</p>}
  </section>;
 }
 const title=payload?.profile.display_name??username;
 function changeTab(next:"overview"|"publications"){setTab(next);playCatalogFeedback("next");}
 return <section className="community-section profile-stage"><ProfileInteractions/>
  {!payload?(error?<div className="profile-state" role="alert"><strong>Perfil indisponível</strong><p>{error}</p></div>:<div className="profile-state" role="status">Carregando perfil…</div>):<>
   <header className="profile-hero">
    <div className="profile-art" aria-hidden="true">{payload.profile.banner_url&&<Image unoptimized width={1200} height={360} alt="" src={payload.profile.banner_url}/>}</div>
    {payload.profile.id&&!payload.profile.can_manage&&<div className="profile-follow-seal"><CommunityFollow authorId={payload.profile.id}/></div>}
    <div className="profile-identity">
     <div className="profile-portrait" aria-hidden="true">
      <div className="profile-portrait-main">
       {payload.profile.avatar_url?<Image unoptimized width={200} height={200} alt="" src={payload.profile.avatar_url}/>:<UserRound size={36}/>}
      </div>
      <svg className="profile-portrait-frame" viewBox="0 0 200 200" fill="none" focusable="false">
       <path d="M1 1H199V129H129V199H1Z M4 4H196V126H126V196H4Z" stroke="#cbd5e1" vectorEffect="non-scaling-stroke"/>
       <path d="M9 9H191V121H121V191H9Z" stroke="#94a3b8" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>
      </svg>
      <span className="profile-portrait-inset"/>
     </div>
     <div className="profile-name"><span className="profile-kicker">{payload.profile.institutional?<><BadgeCheck size={14}/> Perfil institucional</>:"Comunidade Roforge"}</span>
      <h1>{title}</h1><p>@{payload.profile.username}</p></div>
    </div>
   </header>
   <div className="profile-toolbar">
    <nav className="profile-tabs" aria-label="Navegação do perfil">
     <button type="button" aria-pressed={tab==="overview"} onClick={()=>changeTab("overview")}><Compass size={17}/> Visão geral</button>
     <button type="button" aria-pressed={tab==="publications"} onClick={()=>changeTab("publications")}><Layers3 size={17}/> Publicações <span>{payload.publications.length}</span></button>
    </nav>
    {username==="me"&&<Link className="profile-public-link" href={"/perfil/"+encodeURIComponent(payload.profile.username)}>Ver perfil público</Link>}
   </div>
   <div className="profile-panel" key={tab}>
    {tab==="overview"&&<>
     <div className="profile-overview">
      <div><span className="profile-kicker">Apresentação</span><h2>Sobre</h2><p>{payload.profile.bio||"Este perfil ainda não adicionou uma apresentação."}</p>
       <div className="profile-links">{payload.profile.links.filter(link=>link.url.startsWith("https://")).map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"><Link2 size={15}/>{link.label}</a>)}</div>
      </div>
      {payload.profile.id&&<div className="profile-social"><ReputationCard userId={payload.profile.id}/></div>}
     </div>
   {payload.profile.can_manage&&<details className="profile-edit community-form"><summary>Administrar perfil</summary><form onSubmit={e=>void save(e)}>
    <label>Nome público<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Apresentação<textarea maxLength={1600} value={bio} onChange={e=>setBio(e.target.value)}/></label>
    <label>Avatar<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,"avatar");}}/></label>
    <label>Banner<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,"banner");}}/></label>
    <h3>Links públicos</h3>{links.map((item,index)=><div className="community-two" key={index}><input aria-label="Nome do link" maxLength={40} placeholder="Portfólio" value={item.label} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,label:e.target.value}:x))}/><input aria-label="URL do link" type="url" placeholder="https://" value={item.url} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,url:e.target.value}:x))}/></div>)}
    <button type="button" onClick={()=>setLinks(items=>items.length<8?[...items,{label:"",url:""}]:items)}>Adicionar link</button>
    {payload.profile.can_assign_admin&&!payload.profile.roforge_owner_only&&<><label>Admin responsável por este perfil<select value={assignedAdmin} onChange={e=>setAssignedAdmin(e.target.value)}><option value="">Somente owners</option>{payload.admin_options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>{assignedAdmin&&<label className="admin-inline"><input type="checkbox" checked={adminCanTransfer} onChange={e=>setAdminCanTransfer(e.target.checked)}/> Permitir que este admin transfira a conta</label>}</>}
    {payload.profile.institutional&&!payload.profile.roforge_owner_only&&payload.profile.can_transfer&&<label>Transferir para o Gmail confirmado do autor<input type="email" autoComplete="email" placeholder="autor@gmail.com" value={transferEmail} onChange={e=>setTransferEmail(e.target.value)}/><small>A transferência só é concluída quando esse Gmail pertence a uma conta confirmada que já entrou no Roforge ao menos uma vez.</small></label>}
    <button className="community-primary" disabled={busy}>{busy?"Salvando...":"Salvar alterações"}</button>
   </form></details>}

    </>}
    {tab==="overview"&&!!payload.roadmap?.length&&<section className="profile-roadmap">
     <span className="profile-kicker">Projetos do autor</span><h2>Roadmap compartilhado</h2>
     {payload.roadmap.map(r=><article key={r.id}><strong>{r.title}</strong><span>{r.status==="completed"?"Concluído":r.status==="in_progress"?"Em andamento":"Planejado"} · {r.progress}%</span>
      <progress max={100} value={r.progress} aria-label={"Progresso de "+r.title}/></article>)}
    </section>}
    {(tab==="publications"||tab==="overview")&&<section className="profile-publications">
     <span className="profile-kicker">Acervo do autor</span><h2>Publicações e recursos</h2>
     {payload.publications.length?<ProfilePublicationCarousels publications={payload.publications}/>:<div className="profile-state"><strong>Nenhuma publicação disponível</strong><p>Os recursos publicados aparecerão aqui.</p>
      {payload.profile.can_manage&&<Link href="/catalogo/comunidade/enviar">Enviar publicação</Link>}</div>}
    </section>}
   </div>
   {error&&<p className="community-error" role="alert">{error}</p>}
  </>}
 </section>;

}
