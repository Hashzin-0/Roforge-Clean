"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import {BannerParticleReveal} from "@/components/profile/banner-particle-reveal";
import {ProfileFavicon} from "@/components/profile/profile-favicon";
import {ProfileInteractions} from "@/components/profile/profile-interactions";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {CatalogLazyArt} from "@/components/catalog/catalog-lazy-art";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {CommunityFollow} from "@/components/community/community-social-ui";
import dynamic from "next/dynamic";
import type {ProfilePublication} from "@/components/community/profile-publication-carousels";
import {ProfileSkeleton} from "@/components/profile/profile-skeleton";
import {announceOwnAvatar,invalidateOwnProfileIdentity,profilePath,profileRequest as request,streamProfileArchive} from "@/components/profile/profile-request";
import {profileDraftUpdate,profileWritePath} from "@/components/profile/profile-draft";
import {safePublicHttps} from "@/lib/catalog-author-links";
import {ProfileImageField,type ImageTransfer} from "@/components/profile/profile-image-field";
import {postProfileImage,profileImageTypes,type ProfileImageKind} from "@/components/profile/profile-image-request";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";
import {UserRound,Layers3,Compass,Link2,BadgeCheck} from "lucide-react";
const ReputationCard=dynamic(()=>import("@/components/security/security-center-ui").then(module=>module.ReputationCard));
const ProfilePublicationCarousels=dynamic(()=>import("./profile-publication-carousels").then(module=>module.ProfilePublicationCarousels),{loading:()=> <ProfileSkeleton part="publications"/>});

type Profile={id:string|null;username:string;display_name:string;avatar_url:string|null;banner_url:string|null;bio:string;links:Array<{label:string;url:string}>;institutional:boolean;verified?:boolean;can_manage:boolean;roforge_owner_only:boolean;can_assign_admin:boolean;assigned_admin_id:string|null;assigned_admin_can_transfer:boolean;can_transfer:boolean};
type Payload={manageable_profiles?:Array<{slug:string;label:string}>;roadmap?:Array<{id:string;resource_key:string;title:string;status:string;progress:number;target_version:string}>;profile:Profile;publications:ProfilePublication[];admin_options:Array<{id:string;label:string}>};
function messageOf(value:unknown){return value instanceof Error?value.message:"Não foi possível carregar o perfil.";}
type Identity=Omit<Payload,"publications"|"roadmap">;
type Acervo=Pick<Payload,"publications"|"roadmap">;
export function AuthorProfile({username,manage=false,publicView=false}:{username:string;manage?:boolean;publicView?:boolean}){
 const {user,loading:authLoading}=useAuthUser();
 const management=(username==="me"&&!publicView)||manage;
 const [managed,setManaged]=useState("");
 const [tab,setTab]=useState<"overview"|"publications">("overview");
 const [payload,setPayload]=useState<Identity|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[transferEmail,setTransferEmail]=useState("");
 const [transfers,setTransfers]=useState<Partial<Record<ProfileImageKind,ImageTransfer>>>({});
 const uploadRequest=useRef<AbortController|null>(null);
 const avatarPreview=transfers.avatar?.preview,bannerPreview=transfers.banner?.preview;
 useEffect(()=>()=>{if(avatarPreview)URL.revokeObjectURL(avatarPreview);},[avatarPreview]);
 useEffect(()=>()=>{if(bannerPreview)URL.revokeObjectURL(bannerPreview);},[bannerPreview]);
 useEffect(()=>{
  setTransfers({});setBusy(false);
  return()=>{uploadRequest.current?.abort();uploadRequest.current=null;};
 },[username,user?.id]);
 const [notice,setNotice]=useState("");
 const [name,setName]=useState(""),[bio,setBio]=useState(""),[avatar,setAvatar]=useState(""),[banner,setBanner]=useState(""),[assignedAdmin,setAssignedAdmin]=useState(""),[adminCanTransfer,setAdminCanTransfer]=useState(false);
 const [links,setLinks]=useState<Array<{label:string;url:string}>>([]);
 const [acervo,setAcervo]=useState<Acervo|null>(null),[publicationError,setPublicationError]=useState("");
 const applyIdentity=useCallback((result:Identity)=>{
  setPayload(result);setName(result.profile.display_name);setBio(result.profile.bio??"");setAvatar(result.profile.avatar_url??"");setBanner(result.profile.banner_url??"");setLinks(result.profile.links??[]);setAssignedAdmin(result.profile.assigned_admin_id??"");setAdminCanTransfer(result.profile.assigned_admin_can_transfer??false);
 },[]);
 const refresh=useCallback(async()=>applyIdentity(await request(profilePath(username)+"?section=identity") as Identity),[applyIdentity,username]);
 useEffect(()=>{
  if(authLoading)return;
  let active=true;
  const archiveRequest=new AbortController();
  setPayload(null);setAcervo(null);setError("");setNotice("");setPublicationError("");setTab("overview");
  const path=profilePath(username);
  void request(path+"?section=identity").then(result=>{
   if(!active)return;
   applyIdentity(result as Identity);
   if(!management)void streamProfileArchive(username,archiveRequest.signal,event=>{
    if(!active)return;
    if(event.type==="publications"&&Array.isArray(event.publications))setAcervo({publications:event.publications as ProfilePublication[]});
    if(event.type==="roadmap"&&Array.isArray(event.roadmap))setAcervo(previous=>previous?{...previous,roadmap:event.roadmap as Acervo["roadmap"]}:previous);
   }).catch(()=>{if(active)setPublicationError("Não foi possível carregar as publicações.");});
  }).catch(e=>{if(active)setError(messageOf(e));});
  return()=>{active=false;archiveRequest.abort();};
 },[username,user?.id,authLoading,management,applyIdentity]);
 async function uploadImage(file:File,kind:ProfileImageKind){
  if(!payload||uploadRequest.current)return;
  setNotice("");setError("");
  if(!profileImageTypes.some(type=>type===file.type)||file.size>3*1024*1024||file.size===0){setError("Selecione PNG, JPEG ou WebP de até 3 MB.");return;}
  const controller=new AbortController();
  uploadRequest.current=controller;setBusy(true);
  const preview=URL.createObjectURL(file);
  setTransfers(old=>({...old,[kind]:{name:file.name,preview,progress:{phase:"sending",percent:0}}}));
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw new Error("Entre para enviar imagens.");
   const url=await postProfileImage(profileWritePath(payload.profile),kind,file,session.access_token,progress=>{
    if(!controller.signal.aborted)setTransfers(old=>({...old,[kind]:{name:file.name,preview,progress}}));
   },controller.signal);
   if(controller.signal.aborted)return;
   if(kind==="avatar")setAvatar(url);else setBanner(url);
   setPayload(old=>old?{...old,profile:{...old.profile,[kind==="avatar"?"avatar_url":"banner_url"]:url}}:old);
   setTransfers(old=>({...old,[kind]:{name:file.name,progress:{phase:"saved"}}}));
   if(!payload.profile.institutional){
    if(kind==="avatar")announceOwnAvatar({id:session.user.id,url});
    else invalidateOwnProfileIdentity();
   }
  }catch(e){
   if(!controller.signal.aborted){
    setError(messageOf(e));
    setTransfers(old=>({...old,[kind]:{name:file.name,preview,progress:{phase:"failed"}}}));
   }
  }finally{
   if(uploadRequest.current===controller){uploadRequest.current=null;if(!controller.signal.aborted)setBusy(false);}
  }
 }
 function imageFields(){
  return <>{(["avatar","banner"] as const).map(kind=><ProfileImageField key={kind} kind={kind}
   url={safePublicHttps(kind==="avatar"?avatar:banner)} transfer={transfers[kind]} disabled={busy} onSelect={file=>void uploadImage(file,kind)}/>)}</>;
 }
 async function save(event:FormEvent){
  event.preventDefault();if(!payload)return;setBusy(true);setError("");setNotice("");
  try{
   const {path,body}=profileDraftUpdate(payload.profile,{name,bio,banner,avatar,links,assignedAdmin,adminCanTransfer,transferEmail});
   await request(path,"PATCH",body);setTransferEmail("");await refresh();
   setNotice("Alterações do perfil salvas.");
  }catch(e){setError(messageOf(e));}finally{setBusy(false);}
 }
 if(management){
  return <section className="community-section profile-stage profile-management">
   {error&&<p role="alert" className="community-error">{error}</p>}
   {notice&&<p role="status">{notice}</p>}
   {username==="me"&&payload&&!!payload.manageable_profiles?.length&&<label>Perfil administrado
    <select value={managed} onChange={e=>setManaged(e.target.value)}><option value="">Meu perfil pessoal</option>
     {payload.manageable_profiles.map(p=><option key={p.slug} value={p.slug}>{p.label}</option>)}
    </select></label>}
   {managed&&username==="me"?<AuthorProfile key={managed} username={managed} manage/>:!payload?(error?null:<ProfileSkeleton part="management"/>):payload.profile.can_manage?<div className="profile-stream-reveal">
    <header><span className="profile-kicker">Administração</span><h1>{payload.profile.display_name}</h1>
     <Link className="profile-public-link" href={"/perfil/"+encodeURIComponent(payload.profile.username)}>Ver perfil público</Link></header>
    <section className="profile-edit community-form"><h2>Editar perfil</h2><form onSubmit={e=>void save(e)}>
    <FloatingField label="Nome público" required maxLength={payload.profile.institutional?120:100} value={name} onChange={e=>setName(e.target.value)}/>
    <FloatingNote label="Apresentação" maxLength={1600} value={bio} onChange={e=>setBio(e.target.value)}/>
    {imageFields()}
    <h3>Links públicos</h3><p>O primeiro link é aberto pelo ícone nos cards do catálogo.</p>{links.map((item,index)=><div className="community-two" key={index}><input aria-label="Nome do link" maxLength={40} placeholder="Portfólio" value={item.label} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,label:e.target.value}:x))}/><input aria-label="URL do link" type="url" placeholder="https://" value={item.url} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,url:e.target.value}:x))}/>{index===0?<small className="profile-primary-link">Link dos cards</small>:<button type="button" onClick={()=>setLinks(items=>[items[index],...items.filter((_,i)=>i!==index)])}>Usar nos cards</button>}<button type="button" onClick={()=>setLinks(items=>items.filter((_,i)=>i!==index))}>Remover link</button></div>)}
    
    <button type="button" onClick={()=>setLinks(items=>items.length<8?[...items,{label:"",url:""}]:items)}>Adicionar link</button>
    {payload.profile.can_assign_admin&&!payload.profile.roforge_owner_only&&<><label>Admin responsável por este perfil<select value={assignedAdmin} onChange={e=>setAssignedAdmin(e.target.value)}><option value="">Somente owners</option>{payload.admin_options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>{assignedAdmin&&<label className="admin-inline"><input type="checkbox" checked={adminCanTransfer} onChange={e=>setAdminCanTransfer(e.target.checked)}/> Permitir que este admin transfira a conta</label>}</>}
    {payload.profile.institutional&&!payload.profile.roforge_owner_only&&payload.profile.can_transfer&&<label>Transferir para o Gmail confirmado do autor<input type="email" autoComplete="email" placeholder="autor@gmail.com" value={transferEmail} onChange={e=>setTransferEmail(e.target.value)}/><small>A transferência só é concluída quando esse Gmail pertence a uma conta confirmada que já entrou no Roforge ao menos uma vez.</small></label>}
    <button type="button" onClick={()=>{if(window.confirm("Limpar apresentação, banner e links do rascunho? Salve para aplicar.")){setBio("");setBanner("");setLinks([]);}}}>Limpar dados públicos do rascunho</button>
    <button className="community-primary" disabled={busy}>{busy?"Salvando...":"Salvar alterações"}</button>
   </form></section>
    <section><h2>Publicações</h2><p>Gerencie os recursos na área de publicações da comunidade.</p>
     <Link className="profile-public-link" href="/catalogo/comunidade/enviar">Criar publicação</Link>
     <Link className="profile-public-link" href="/catalogo/comunidade">Abrir comunidade</Link></section>
   </div>:<p role="alert">Você não pode administrar este perfil.</p>}
  </section>;
 }
 const title=payload?.profile.display_name??username;
 function changeTab(next:"overview"|"publications"){setTab(next);playCatalogFeedback("next");}
 return <section className="community-section profile-stage"><ProfileInteractions/><ProfileFavicon avatar={payload?.profile.avatar_url}/>
  {notice&&<p role="status">{notice}</p>}
  {!payload?(error?<div className="profile-state" role="alert"><strong>Perfil indisponível</strong><p>{error==="PROFILE_NOT_FOUND"?"Não encontramos um perfil com esse endereço.":"Não foi possível abrir o perfil agora."}</p></div>:<ProfileSkeleton part="public"/>):<>
   <header className="profile-hero profile-stream-reveal">
    <div className="profile-art" aria-hidden="true">{payload.profile.banner_url&&<BannerParticleReveal priority src={payload.profile.banner_url}/>}</div>
    {payload.profile.id&&!payload.profile.can_manage&&<div className="profile-follow-seal"><CommunityFollow authorId={payload.profile.id}/></div>}
    <div className="profile-identity">
     <div className="profile-avatar-wrap" data-verified={payload.profile.verified===true}>
      <div className="profile-avatar">{payload.profile.avatar_url?<CatalogLazyArt priority kind="avatar" src={payload.profile.avatar_url} fallback={<UserRound size={36} aria-hidden="true"/>}/>:<UserRound size={36} aria-hidden="true"/>}</div>
      {payload.profile.verified===true&&<span className="profile-avatar-verification" title="Perfil verificado"><BadgeCheck size={18} aria-hidden="true"/><span className="sr-only">Perfil verificado</span></span>}
     </div>
     <div className="profile-name"><span className="profile-kicker">{payload.profile.institutional?<><BadgeCheck size={14}/> Perfil institucional</>:"Comunidade Roforge"}</span>
      <h1>{title}</h1><p>@{payload.profile.username}</p></div>
    </div>
   </header>
   <div className="profile-toolbar profile-stream-reveal">
    <nav className="profile-tabs" aria-label="Navegação do perfil">
     <button type="button" aria-pressed={tab==="overview"} onClick={()=>changeTab("overview")}><Compass size={17}/> Visão geral</button>
     <button type="button" aria-pressed={tab==="publications"} onClick={()=>changeTab("publications")}><Layers3 size={17}/> Publicações {acervo&&<span>{acervo.publications.length}</span>}</button>
    </nav>
    {username==="me"&&!publicView&&<Link className="profile-public-link" href={"/perfil/"+encodeURIComponent(payload.profile.username)}>Ver perfil público</Link>}
   </div>
   <div className="profile-panel" key={tab}>
    {tab==="overview"&&<>
     <div className="profile-overview">
      <div><span className="profile-kicker">Apresentação</span><h2>Sobre</h2><p>{payload.profile.bio||"Este perfil ainda não adicionou uma apresentação."}</p>
       <div className="profile-links">{payload.profile.links.filter(link=>link.url.startsWith("https://")).map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"><Link2 size={15}/>{link.label}</a>)}</div>
      </div>
      {payload.profile.id&&!!acervo?.publications.length&&<div className="profile-social"><ReputationCard userId={payload.profile.id}/></div>}
     </div>
   {payload.profile.can_manage&&<details className="profile-edit community-form"><summary>Administrar perfil</summary><form onSubmit={e=>void save(e)}>
    <FloatingField label="Nome público" required maxLength={payload.profile.institutional?120:100} value={name} onChange={e=>setName(e.target.value)}/>
    <FloatingNote label="Apresentação" maxLength={1600} value={bio} onChange={e=>setBio(e.target.value)}/>
    {imageFields()}
    <h3>Links públicos</h3><p>O primeiro link é aberto pelo ícone nos cards do catálogo.</p>{links.map((item,index)=><div className="community-two" key={index}><input aria-label="Nome do link" maxLength={40} placeholder="Portfólio" value={item.label} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,label:e.target.value}:x))}/><input aria-label="URL do link" type="url" placeholder="https://" value={item.url} onChange={e=>setLinks(items=>items.map((x,i)=>i===index?{...x,url:e.target.value}:x))}/>{index===0?<small className="profile-primary-link">Link dos cards</small>:<button type="button" onClick={()=>setLinks(items=>[items[index],...items.filter((_,i)=>i!==index)])}>Usar nos cards</button>}</div>)}
    <button type="button" onClick={()=>setLinks(items=>items.length<8?[...items,{label:"",url:""}]:items)}>Adicionar link</button>
    {payload.profile.can_assign_admin&&!payload.profile.roforge_owner_only&&<><label>Admin responsável por este perfil<select value={assignedAdmin} onChange={e=>setAssignedAdmin(e.target.value)}><option value="">Somente owners</option>{payload.admin_options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>{assignedAdmin&&<label className="admin-inline"><input type="checkbox" checked={adminCanTransfer} onChange={e=>setAdminCanTransfer(e.target.checked)}/> Permitir que este admin transfira a conta</label>}</>}
    {payload.profile.institutional&&!payload.profile.roforge_owner_only&&payload.profile.can_transfer&&<label>Transferir para o Gmail confirmado do autor<input type="email" autoComplete="email" placeholder="autor@gmail.com" value={transferEmail} onChange={e=>setTransferEmail(e.target.value)}/><small>A transferência só é concluída quando esse Gmail pertence a uma conta confirmada que já entrou no Roforge ao menos uma vez.</small></label>}
    <button className="community-primary" disabled={busy}>{busy?"Salvando...":"Salvar alterações"}</button>
   </form></details>}

    </>}
    {tab==="overview"&&!!acervo?.roadmap?.length&&<section className="profile-roadmap profile-stream-reveal">
     <span className="profile-kicker">Projetos do autor</span><h2>Roadmap compartilhado</h2>
     {acervo.roadmap.map(r=><article key={r.id}><strong>{r.title}</strong><span>{r.status==="completed"?"Concluído":r.status==="in_progress"?"Em andamento":"Planejado"} · {r.progress}%</span>
      <progress max={100} value={r.progress} aria-label={"Progresso de "+r.title}/></article>)}
    </section>}
    {(tab==="publications"||tab==="overview")&&<section className="profile-publications">
     <span className="profile-kicker">Acervo do autor</span><h2>Publicações e recursos</h2>
     {!acervo?(publicationError?<p role="alert">{publicationError}</p>:<ProfileSkeleton part="publications"/>):acervo.publications.length?<div className="profile-stream-reveal"><ProfilePublicationCarousels publications={acervo.publications}/></div>:<div className="profile-state profile-stream-reveal"><strong>Nenhuma publicação disponível</strong><p>Os recursos publicados aparecerão aqui.</p>
      {payload.profile.can_manage&&<Link href="/catalogo/comunidade/enviar">Enviar publicação</Link>}</div>}
    </section>}
   </div>
   {error&&<p className="community-error" role="alert">{error}</p>}
  </>}
 </section>;

}
