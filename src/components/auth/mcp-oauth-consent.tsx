"use client";
import Image from "next/image";
import {useCallback,useEffect,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from "react";
import {useSearchParams} from "next/navigation";
import {ArrowRight,Check,ChevronRight,Code2,ExternalLink,LockKeyhole,LogIn,RefreshCw,ShieldCheck,UserRound,X} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";

type AuthorizationDetails={
 client?:{name?:string;client_name?:string;logo_uri?:string;client_uri?:string};
 client_name?:string;scopes?:string[];scope?:string;redirect_uri?:string;
};
type Phase="ready"|"authorizing"|"redirecting";
type AuthorizationLookup={data:unknown;error:string|null};
const pendingAuthorizationLookups=new Map<string,Promise<AuthorizationLookup>>();
function lookupAuthorization(authorizationId:string,userId:string,force=false):Promise<AuthorizationLookup>{
 const key=userId+":"+authorizationId;
 if(force)pendingAuthorizationLookups.delete(key);
 const existing=pendingAuthorizationLookups.get(key);
 if(existing)return existing;
 const promise=supabaseBrowser().auth.oauth.getAuthorizationDetails(authorizationId)
  .then(({data,error})=>({data,error:error?.message??null}))
  .catch(()=>({data:null,error:"Falha ao consultar a autorização. Verifique sua conexão."}))
  .then(result=>{
   // Only successful one-shot lookups are cached, including automatic approval redirects.
   if(result.error)pendingAuthorizationLookups.delete(key);
   return result;
  });
 pendingAuthorizationLookups.set(key,promise);
 if(pendingAuthorizationLookups.size>16)pendingAuthorizationLookups.delete(pendingAuthorizationLookups.keys().next().value!);
 return promise;
}
const CLIENTS=[
 {match:/chatgpt|openai/i,name:"ChatGPT",mark:"✳"},
 {match:/cursor/i,name:"Cursor",mark:"◇"},
 {match:/claude|anthropic/i,name:"Claude",mark:"✳"},
 {match:/visual studio code|vscode|vs code/i,name:"VS Code",mark:"⌘"},
 {match:/windsurf/i,name:"Windsurf",mark:"≈"},
 {match:/gemini/i,name:"Gemini",mark:"✦"},
 {match:/codex/i,name:"Codex",mark:"⌘"},
 {match:/cline/i,name:"Cline",mark:"⌁"},
 {match:/roo code|roo-code/i,name:"Roo Code",mark:"⌘"},
 {match:/zed/i,name:"Zed",mark:"Z"},
 {match:/continue/i,name:"Continue",mark:"↗"}
];
function trustedImage(value:unknown):string|null{
 if(typeof value!=="string")return null;
 try{const url=new URL(value);return url.protocol==="https:"&&value.length<=2048?url.href:null;}catch{return null;}
}
function detectMcpClient(name:string){
 return CLIENTS.find(c=>c.match.test(name))??{name:name.slice(0,64)||"Cliente MCP",mark:"⌘"};
}
function OAuthAvatar({src,name,className=""}:{src:string|null;name:string;className?:string}){
 return <span className={"mcp-avatar "+className} aria-label={"Conta: "+name}>
  {src?<span className="mcp-avatar-photo" style={{backgroundImage:"url("+JSON.stringify(src)+")"}}/>:<UserRound size={25} aria-hidden="true"/>}
 </span>;
}
export function McpOAuthConsent(){
 const params=useSearchParams();
 const authorizationId=params.get("authorization_id");
 const {user,loading}=useAuthUser();
 const [details,setDetails]=useState<AuthorizationDetails|null>(null);
 const [fetching,setFetching]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [phase,setPhase]=useState<Phase>("ready");
 const [progress,setProgress]=useState(0);
 const [redirectUrl,setRedirectUrl]=useState<string|null>(null);
 const rail=useRef<HTMLDivElement>(null);
 const dragging=useRef<number|null>(null);
 const grabOffset=useRef(0);
 const [isDragging,setIsDragging]=useState(false);
 const triggered=useRef(false);
 const redirectRef=useRef<number|null>(null);
 const requestRef=useRef(0);
 const [retry,setRetry]=useState(0);
 const meta=user?.user_metadata as Record<string,unknown>|undefined;
 const avatar=trustedImage(meta?.avatar_url??meta?.picture);
 const displayName=(typeof meta?.full_name==="string"&&meta.full_name)||(typeof meta?.name==="string"&&meta.name)||user?.email||"Minha conta";
 const clientRaw=details?.client?.client_name||details?.client?.name||details?.client_name||"Cliente MCP";
 const client=useMemo(()=>detectMcpClient(clientRaw),[clientRaw]);
 const clientImage=trustedImage(details?.client?.logo_uri);
 const scopes=useMemo(()=>Array.isArray(details?.scopes)?details.scopes:
   typeof details?.scope==="string"?details.scope.split(/\s+/).filter(Boolean):[],[details]);
 const authError=/authorization not found|not found|expired|invalid authorization|cannot be processed|no longer pending/i.test(error||"");
 useEffect(()=>{
  const id=++requestRef.current;
  setDetails(null);setError(null);setProgress(0);setPhase("ready");triggered.current=false;
  if(!authorizationId||!user?.id||loading){setFetching(false);return;}
  setFetching(true);
  // Supabase can consume an authorization on lookup when prior consent exists.
  // Reuse the same lookup across React rerenders / StrictMode remounts.
  void lookupAuthorization(authorizationId,user.id,retry>0).then(({data,error:failure})=>{
   if(requestRef.current!==id)return;
   if(failure){setError(failure);return;}
   if(!data){setError("Solicitação de autorização não encontrada.");return;}
   const value=data as AuthorizationDetails&{redirect_url?:string;authorization_id?:string};
   if(typeof value.redirect_url==="string"&&value.redirect_url){
    if(!validRedirect(value.redirect_url)){setError("Redirecionamento OAuth inválido.");return;}
    setRedirectUrl(value.redirect_url);
    setPhase("redirecting");
    window.location.assign(value.redirect_url);
    return;
   }
   if(!value.authorization_id&&!value.client&&!value.redirect_uri){
    setError("Resposta OAuth inesperada. Inicie uma nova conexão.");return;
   }
   setDetails(value);
  }).finally(()=>{if(requestRef.current===id)setFetching(false);});
  return()=>{if(requestRef.current===id)requestRef.current=id+1;};
 },[authorizationId,user?.id,loading,retry]);
 useEffect(()=>()=>{if(redirectRef.current!==null)window.clearTimeout(redirectRef.current);},[]);
 const reset=useCallback(()=>{setPhase("ready");setProgress(0);setBusy(false);triggered.current=false;dragging.current=null;},[]);
 async function signIn(){
  if(!authorizationId||busy)return;
  setBusy(true);setError(null);
  const next="/oauth/consent?authorization_id="+encodeURIComponent(authorizationId);
  try{
   const {error:failure}=await supabaseBrowser().auth.signInWithOAuth({
    provider:"google",
    options:{redirectTo:window.location.origin+"/auth/callback?next="+encodeURIComponent(next)}
   });
   if(failure)throw failure;
  }catch(e){setError(e instanceof Error?e.message:"Falha ao iniciar login.");setBusy(false);}
 }
 function validRedirect(raw:string){
  try{
   const url=new URL(raw);
   if(!["https:","http:"].includes(url.protocol))return false;
   if(url.protocol==="http:"&&!["localhost","127.0.0.1","[::1]"].includes(url.hostname))return false;
   return !url.username&&!url.password;
  }catch{return false;}
 }
 async function decide(approve:boolean){
  if(!authorizationId||busy||!details)return;
  setBusy(true);setError(null);setPhase(approve?"authorizing":"ready");
  try{
   const result=approve?await supabaseBrowser().auth.oauth.approveAuthorization(authorizationId):
     await supabaseBrowser().auth.oauth.denyAuthorization(authorizationId);
   if(result.error)throw result.error;
   const target=result.data?.redirect_url;
   if(!target||!validRedirect(target))throw new Error("O servidor não forneceu um redirecionamento OAuth válido.");
   if(approve){
    setRedirectUrl(target);setPhase("redirecting");
    redirectRef.current=window.setTimeout(()=>window.location.assign(target),1150);
   }else window.location.assign(target);
  }catch(e){setError(e instanceof Error?e.message:"Não foi possível concluir a autorização.");reset();}
 }
 function updatePointer(clientX:number){
  const bounds=rail.current?.getBoundingClientRect();
  if(!bounds)return 0;
  const element=rail.current!;
  const available=Math.max(1,element.clientWidth-72);
  const percent=Math.min(100,Math.max(0,(clientX-bounds.left-element.clientLeft-36-grabOffset.current)/available*100));
  setProgress(percent);
  return percent;
 }
 function onPointerDown(e:PointerEvent<HTMLDivElement>){
  if(!details||busy||!user)return;
  dragging.current=e.pointerId;
  const thumb=e.currentTarget.querySelector(".mcp-slide-thumb")?.getBoundingClientRect();
  grabOffset.current=thumb&&e.clientX>=thumb.left&&e.clientX<=thumb.right?e.clientX-(thumb.left+thumb.width/2):0;
  setIsDragging(true);
  e.currentTarget.setPointerCapture(e.pointerId);
  updatePointer(e.clientX);
 }
 function onPointerMove(e:PointerEvent<HTMLDivElement>){
  if(dragging.current!==e.pointerId)return;
  updatePointer(e.clientX);
 }
 function onPointerEnd(e:PointerEvent<HTMLDivElement>){
  if(dragging.current!==e.pointerId)return;
  dragging.current=null;
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  const value=updatePointer(e.clientX);
  setIsDragging(false);grabOffset.current=0;
  if(value>=92&&!triggered.current){triggered.current=true;setProgress(100);void decide(true);}
  else setProgress(0);
 }
 function onSliderKey(e:KeyboardEvent<HTMLDivElement>){
  if(e.key==="ArrowRight"){e.preventDefault();setProgress(p=>Math.min(100,p+20));}
  if(e.key==="ArrowLeft"){e.preventDefault();setProgress(p=>Math.max(0,p-20));}
  if(e.key==="Home"){e.preventDefault();setProgress(0);}
  if(e.key==="End"){e.preventDefault();setProgress(100);}
  if((e.key==="Enter"||e.key===" ")&&!triggered.current){
   e.preventDefault();triggered.current=true;setProgress(100);void decide(true);
  }
 }
 const canConnect=!!user&&!!details&&!busy&&!error;
 return <main className={"mcp-consent-page"+(phase==="redirecting"?" is-redirecting":"")}>
  <div className="mcp-consent-stars" aria-hidden="true"/>
  <section className="mcp-consent-shell" aria-labelledby="mcp-consent-title">
   <header className="mcp-consent-top mcp-exit">
    <span className="mcp-consent-brand"><span className="mcp-brand-mark"><Image src="/icon.svg" width={25} height={25} alt="" unoptimized/></span> ROFORGE <em>/ MCP</em></span>
    <span className="mcp-consent-security"><ShieldCheck size={15}/> CONEXÃO SEGURA</span>
   </header>
   <div className="mcp-consent-stage mcp-exit">
    <div className="mcp-connect-node"><span className="mcp-client-logo" aria-label={client.name}>{clientImage?<span className="mcp-client-photo" style={{backgroundImage:"url("+JSON.stringify(clientImage)+")"}}/>:client.mark}</span><span>{client.name}</span></div>
    <div className="mcp-link-bridge" aria-hidden="true"><span/><div className="mcp-link-center"><Code2 size={21}/></div><span/></div>
    <div className="mcp-connect-node"><span className="mcp-roforge-logo"><Image src="/icon.svg" width={74} height={74} alt="Ícone Roforge" unoptimized/></span><span>Roforge</span></div>
   </div>
   <div className="mcp-consent-copy mcp-exit">
    <span className="mcp-consent-eyebrow">AUTORIZAÇÃO DE ACESSO</span>
    <h1 id="mcp-consent-title">{phase==="authorizing"?"Estabelecendo conexão":user?"Conecte seu ambiente":"Entre para continuar"}</h1>
    <p>{user?"Vincule sua conta Roforge ao ambiente solicitado. Você controla a autorização.":"Entre na sua conta para revisar e autorizar o acesso do cliente MCP."}</p>
   </div>
   {!authorizationId?<div className="mcp-consent-alert mcp-exit" role="alert">Solicitação OAuth ausente. Inicie a conexão novamente no seu aplicativo MCP.</div>:
    loading?<p className="mcp-consent-status mcp-exit" role="status">Verificando sua sessão...</p>:
    !user?<div className="mcp-consent-login mcp-exit"><LogIn size={24}/><strong>Login rápido</strong><p>Use sua conta Google. Ao concluir, você retornará a esta mesma solicitação de conexão.</p><button type="button" onClick={()=>void signIn()} disabled={busy}>{busy?"Abrindo login...":"Continuar com Google"}<ArrowRight size={17}/></button></div>:
    fetching?<p className="mcp-consent-status mcp-exit" role="status">Verificando as permissões solicitadas...</p>:
    error&&!details?<div className="mcp-consent-alert mcp-exit" role="alert"><ShieldCheck size={22}/><strong>{authError?"Solicitação encerrada ou inválida":"Não foi possível carregar a conexão"}</strong><p>{authError?"O aplicativo precisa iniciar uma nova autorização. Por segurança, não reutilizamos solicitações expiradas.":error}</p>{!authError&&<button type="button" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={16}/> Tentar novamente</button>}</div>:
    details?<div className="mcp-consent-grant mcp-exit">
     <div className="mcp-consent-account"><OAuthAvatar src={avatar} name={displayName}/><div><small>CONTA ROFORGE</small><strong>{displayName}</strong><span>{user.email}</span></div><Check size={18}/></div>
     <div className="mcp-consent-permission"><div><LockKeyhole size={17}/><strong>Permissões solicitadas</strong></div><ul>{scopes.length?scopes.map(scope=><li key={scope}>{scope}</li>):<li>Escopos padrão da conexão MCP</li>}</ul>{details.redirect_uri&&<p>Retorno ao aplicativo: <span>{(()=>{try{return new URL(details.redirect_uri).host||"Aplicativo local";}catch{return "Cliente registrado";}})()}</span></p>}</div>
     <div className={"mcp-slide-rail"+(busy?" is-busy":"")+(isDragging?" is-dragging":"")} ref={rail} role="slider" aria-label="Deslize o avatar para autorizar a conexão" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-valuetext={progress>=92?"Pronto para conectar":"Deslize para conectar"} tabIndex={canConnect?0:-1} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={()=>{dragging.current=null;grabOffset.current=0;setIsDragging(false);setProgress(0);}} onKeyDown={onSliderKey} style={{"--slide-ratio":progress/100,"--slide-angle":progress*3.6+"deg"} as CSSProperties}>
      <div className="mcp-slide-fill" aria-hidden="true"/>
      <OAuthAvatar src={avatar} name={displayName} className="mcp-slide-thumb"/>
      <span className="mcp-slide-caption">{busy?"Autorizando...":"Deslize para conectar"} <ChevronRight size={16}/></span>
      <ChevronRight className="mcp-slide-chevron" size={23}/>
     </div>
     <div className="mcp-consent-actions"><button type="button" onClick={()=>void decide(false)} disabled={busy}><X size={15}/> Recusar conexão</button><small>Use as setas e Enter para conectar por teclado.</small></div>
    </div>:null}
   {error&&details&&<p className="mcp-consent-error mcp-exit" role="alert">{error}</p>}
   <footer className="mcp-consent-bottom mcp-exit"><ShieldCheck size={15}/> OAuth · Permissões verificadas antes da conexão <ExternalLink size={13}/></footer>
  </section>
  {phase==="redirecting"&&<div className="mcp-redirect-scene" role="status" aria-live="polite">
    <div className="mcp-redirect-orbit"><div className="mcp-redirect-rings"/><OAuthAvatar src={avatar} name={displayName} className="mcp-redirect-avatar"/><div className="mcp-redirect-emblem"><Image src="/icon.svg" width={49} height={49} alt="Roforge" unoptimized/></div></div>
    <h2 className="mcp-redirect-beam">Redirecionando...</h2>
    <p>Retornando ao seu ambiente de trabalho</p>
    {redirectUrl&&<a href={redirectUrl}>Continuar para o aplicativo <ArrowRight size={14}/></a>}
  </div>}
 </main>;
}
