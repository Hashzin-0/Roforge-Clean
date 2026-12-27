"use client";

import {useEffect,useId,useRef,useState,type FormEvent,type KeyboardEvent} from "react";
import {ArrowUp,ImagePlus,MessageCircle,MessagesSquare,Plus,Lightbulb,Star,X} from "lucide-react";
import Link from "next/link";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {COMMENT_IMAGE_LIMIT,COMMENT_IMAGE_TYPES,conversationKinds,type ConversationKind} from "@/lib/catalog-conversation";
import {BeveledTabStroke} from "@/components/catalog/beveled-tab-stroke";
import {communityRequest,encodeMediaFor,errorText} from "./phase4-client";
import "./catalog-interactions.css";

const tabs={
 comment:{label:"Comentários",icon:MessageCircle,placeholder:"Escreva um comentário…"},
 discussion:{label:"Discussões",icon:MessagesSquare,placeholder:"Abra uma discussão…"},
 request:{label:"Pedidos",icon:Lightbulb,placeholder:"Descreva seu pedido…"},
 feedback:{label:"Avaliações",icon:Star,placeholder:"Conte como o recurso funcionou para você…"},
};
type Item={id:string;status:string;body:string;created_at:string;image_url?:string|null;image_available?:boolean;profiles:{username:string;display_name:string}|null};
const formatDate=new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"short"});
const errors:Record<string,string>={
 AUTH_REQUIRED:"Entre na sua conta para participar.",TERMS_ACCEPTANCE_REQUIRED:"Aceite os termos da comunidade antes de enviar.",
 INVALID_IMAGE:"Não consegui abrir essa imagem. Tente outro PNG, JPG ou WebP.",IMAGE_UPLOAD_FAILED:"Não consegui anexar a imagem. Tente novamente.",
 WRITE_FAILED:"Não consegui registrar o envio. Seu rascunho foi mantido.",RATE_LIMITED:"Aguarde um pouco antes de tentar de novo.",
};
const describe=(e:unknown)=>errors[errorText(e)]??"Não foi possível concluir a ação. Tente novamente.";

function DisplayAttachment({url,refresh}:{url?:string|null;refresh:()=>void}){
 const [failed,setFailed]=useState<string|null>(null);
 if(!url||failed===url)return <button type="button" onClick={refresh}>Recarregar imagem</button>;
 // eslint-disable-next-line @next/next/no-img-element
 return <img className="rf-conversation-image" src={url} loading="lazy" decoding="async" referrerPolicy="no-referrer" alt="Imagem anexada pelo autor" onError={()=>setFailed(url)}/>;
}

function Conversation({kind,resourceKey}:{kind:ConversationKind;resourceKey:string}){
 const {user}=useAuthUser();
 const [loaded,setLoaded]=useState<{viewer:string;items:Item[];moderate:boolean}|null>(null),[busy,setBusy]=useState(false);
 const [status,setStatus]=useState(""),[failed,setFailed]=useState(false),[body,setBody]=useState(""),[reload,setReload]=useState(0);
 const [image,setImage]=useState<{file:File;url:string}|null>(null);
 const [menu,setMenu]=useState(false);
 const file=useRef<HTMLInputElement>(null);
 const input=useRef<HTMLTextAreaElement>(null);
 const errorId=useId();
 const viewer=user?.id??"";
 const items=loaded?.viewer===viewer?loaded.items:null;
 const moderate=loaded?.viewer===viewer&&loaded.moderate;
 const path="/api/v3/catalog/interactions?key="+encodeURIComponent(resourceKey)+"&kind="+kind;
 useEffect(()=>{
  let current=true;
  setLoaded(null);setFailed(false);
  void communityRequest(path).then(result=>{if(current){setLoaded({viewer,items:result.items as Item[],moderate:result.moderate===true});}})
   .catch(()=>{if(current){setFailed(true);setLoaded({viewer,items:[],moderate:false});}});
  return()=>{current=false;};
 },[path,viewer,reload]);
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image.url);},[image]);
 const submittable=!!user&&!busy&&(body.trim().length>=2||!!image&&!body.trim().length);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!submittable)return;
  setBusy(true);setStatus("");
  try{
   const media=image?await encodeMediaFor(image.file,COMMENT_IMAGE_TYPES):null;
   await communityRequest(path,"POST",{kind,body,...(media?{image:{mediaType:media.mediaType,content:media.content}}:{})});
   setBody("");setImage(null);setMenu(false);
   setStatus("Enviado para moderação. Aparece aqui depois da aprovação.");setReload(n=>n+1);
  }catch(e){setStatus(describe(e));}finally{setBusy(false);}
 }
 async function decide(id:string,decision:"approved"|"rejected"){
  setBusy(true);setStatus("");
  try{await communityRequest(path,"PATCH",{id,status:decision});setStatus("Decisão registrada.");setReload(n=>n+1);}
  catch(e){setStatus(describe(e));}finally{setBusy(false);}
 }
 function attach(selected:File|undefined){
  setMenu(false);if(!selected)return;
  if(selected.size===0||selected.size>COMMENT_IMAGE_LIMIT){setStatus("Escolha uma imagem de até 1,5 MB.");return;}
  if(!COMMENT_IMAGE_TYPES.some(mime=>mime===selected.type)){setStatus("Escolha uma imagem PNG, JPG ou WebP.");return;}
  setStatus("");setImage({file:selected,url:URL.createObjectURL(selected)});input.current?.focus();
 }
 return <section className="rf-conversation" aria-label={tabs[kind].label}>
  <div className="rf-conversation-feed" aria-busy={items===null}>
   {items===null?<div className="rf-conversation-skeleton" role="status" aria-label="Carregando mensagens"><i/><i/></div>:
    failed?<div className="rf-conversation-empty"><p>As mensagens não carregaram.</p><button type="button" onClick={()=>setReload(n=>n+1)}>Tentar novamente</button></div>:
    !items.length?<div className="rf-conversation-empty"><MessageCircle size={23} aria-hidden="true"/><p>Nenhuma mensagem por aqui ainda.</p></div>:
    <ol>{items.slice().reverse().map(item=><li key={item.id} className="rf-conversation-post">
     <span className="rf-conversation-monogram" aria-hidden="true">{(item.profiles?.display_name??"?").slice(0,1).toLocaleUpperCase("pt-BR")}</span>
     <article>
      <header>{item.profiles?<Link href={"/perfil/"+encodeURIComponent(item.profiles.username)}>{item.profiles.display_name}</Link>:<span>Membro da comunidade</span>}
       {item.created_at&&Number.isFinite(Date.parse(item.created_at))&&<time dateTime={item.created_at}>{formatDate.format(new Date(item.created_at))}</time>}
       {item.status==="pending"&&<span className="rf-conversation-pending">Em moderação</span>}
      </header>
      {item.body&&<p>{item.body}</p>}
      {(item.image_available||item.image_url)&&<DisplayAttachment url={item.image_url} refresh={()=>setReload(n=>n+1)}/>}
      {moderate&&item.status==="pending"&&<div className="rf-conversation-moderate">
       <button type="button" disabled={busy} onClick={()=>void decide(item.id,"approved")}>Aprovar</button>
       <button type="button" disabled={busy} onClick={()=>void decide(item.id,"rejected")}>Rejeitar</button>
      </div>}
     </article>
    </li>)}</ol>}
  </div>
  <form onSubmit={submit} className="rf-conversation-compose" aria-describedby={errorId}>
   {image&&<div className="rf-conversation-preview">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={image.url} alt="Prévia do anexo"/><span>{image.file.name}</span>
    <button type="button" onClick={()=>setImage(null)} disabled={busy} aria-label="Remover imagem"><X size={16}/></button>
   </div>}
   <div className="rf-conversation-composer-row" data-attachment={kind==="comment"}>
    {kind==="comment"&&<div className="rf-conversation-attachments" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMenu(false);}}
     onKeyDown={e=>{if(e.key==="Escape"){setMenu(false);e.currentTarget.querySelector("button")?.focus();}}}>
     <button aria-label="Adicionar anexo" type="button" aria-expanded={menu} onClick={()=>setMenu(current=>!current)} disabled={!user||busy}><Plus size={20}/></button>
     {menu&&<button className="rf-conversation-image-menu" type="button" onClick={()=>{file.current?.click();setMenu(false);}}><ImagePlus size={18}/>Anexar imagem</button>}
     <input ref={file} type="file" hidden accept={COMMENT_IMAGE_TYPES.join(",")} onChange={e=>{attach(e.target.files?.[0]);e.target.value="";}}/>
    </div>}
    <textarea ref={input} aria-label="Mensagem" placeholder={tabs[kind].placeholder} rows={1} value={body} maxLength={3000} disabled={!user||busy} onChange={e=>setBody(e.target.value)}
     onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(submittable)e.currentTarget.form?.requestSubmit();}}}/>
    <button type="submit" className="rf-conversation-send" disabled={!submittable} aria-label="Enviar para moderação"><ArrowUp size={19}/></button>
   </div>
   <p id={errorId} className="rf-conversation-status" role="status">{status||(user?"As mensagens passam pela moderação.":"Entre na sua conta para participar.")}</p>
  </form>
 </section>;
}
export function CatalogInteractions({resourceKey}:{resourceKey:string}){
 const id=useId();
 const [kind,setKind]=useState<ConversationKind>("comment");
 const [visited,setVisited]=useState<ConversationKind[]>(["comment"]);
 function select(next:ConversationKind){
  setKind(next);setVisited(previous=>previous.includes(next)?previous:[...previous,next]);
 }
 useEffect(()=>{
  const follow=()=>{
   if(!["#avaliacoes","#avaliacoes-positivas","#avaliacoes-negativas"].includes(location.hash))return;
   setKind("feedback");setVisited(previous=>previous.includes("feedback")?previous:[...previous,"feedback"]);
  };
  follow();window.addEventListener("hashchange",follow);return()=>window.removeEventListener("hashchange",follow);
 },[]);
 function navigate(e:KeyboardEvent<HTMLButtonElement>,base:ConversationKind){
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();
  const index=conversationKinds.indexOf(base);
  const next=conversationKinds[e.key==="Home"?0:e.key==="End"?3:(index+(e.key==="ArrowRight"?1:3))%4];
  select(next);document.getElementById(id+next)?.focus();
 }
 return <div className="rf-conversation-widget">
  <div className="rf-conversation-tabs" role="tablist" aria-label="Tipos de conversa">
   {conversationKinds.map(key=>{const Icon=tabs[key].icon;return <button type="button" key={key} role="tab" id={id+key} aria-controls={id+"panel-"+key}
    aria-selected={kind===key} tabIndex={kind===key?0:-1} onClick={()=>select(key)} onKeyDown={e=>navigate(e,key)}>
     <Icon size={15} aria-hidden="true"/>{tabs[key].label}<BeveledTabStroke cut={8}/>
   </button>;})}
  </div>
  <span id="avaliacoes"/><span id="avaliacoes-positivas"/><span id="avaliacoes-negativas"/>
  {conversationKinds.map(key=><div key={key} id={id+"panel-"+key} role="tabpanel" aria-labelledby={id+key} hidden={key!==kind}>
   {visited.includes(key)&&<Conversation resourceKey={resourceKey} kind={key}/>}
  </div>)}
 </div>;
}
