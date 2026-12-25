"use client";
import Link from "next/link";
import {useEffect,useId,useRef,useState} from "react";
import {LogIn,LogOut,UserRound,Heart,ShieldCheck,LockKeyhole,Settings,ChevronDown,Grip} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {useThemeCord} from "@/components/ui/theme-cord-context";
import {ProfileVoiceDev} from "./profile-voice-dev";
import {AdminHeaderLink} from "@/components/admin/admin-header-link";

// Original 200/60 px avatar composition, reduced proportionally for the header.
const warmProfile=()=>{void import("@/components/profile/profile-request").then(module=>module.prefetchOwnProfile()).catch(()=>{});};
const avatarCutout="M100 0A100 100 0 0 1 200 100V130H130V200H100A100 100 0 0 1 100 0Z";

export function GoogleAuthControl({inline=false}:{inline?:boolean}){
 const {user,loading}=useAuthUser();
 const photoClipId=useId(),menuRef=useRef<HTMLDetailsElement>(null);
 const cord=useThemeCord();
 useEffect(()=>{
  const dismiss=(event:PointerEvent)=>{const menu=menuRef.current;if(menu?.open&&event.target instanceof Node&&!menu.contains(event.target))menu.open=false;};
  const escape=(event:KeyboardEvent)=>{const menu=menuRef.current;if(event.key==="Escape"&&menu?.open){menu.open=false;menu.querySelector("summary")?.focus();}};
  document.addEventListener("pointerdown",dismiss);
  document.addEventListener("keydown",escape);
  return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
 },[]);
 const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 async function signIn(){
  setBusy(true);setError(null);
  const {error:authError}=await supabaseBrowser().auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/auth/callback"+(window.location.pathname==="/equipe"?"?next=%2Fequipe":"")}});
  if(authError)setError("Não foi possível iniciar o login Google: "+authError.message);
  setBusy(false);
 }
 async function signOut(){
  setBusy(true);setError(null);
  const {error:authError}=await supabaseBrowser().auth.signOut();
  if(authError)setError("Não foi possível sair: "+authError.message);
  setBusy(false);
 }
 const metadata=user?.user_metadata as Record<string,unknown>|undefined;
 const fullName=metadata&&(typeof metadata.full_name==="string"?metadata.full_name:typeof metadata.name==="string"?metadata.name:undefined);
 const avatar=metadata&&typeof metadata.avatar_url==="string"&&/^https:\/\//.test(metadata.avatar_url)?metadata.avatar_url:null;
 return <div className={"roforge-account"+(inline?" account-inline":"")}>
  {loading?<span className="roforge-account-loading" aria-live="polite">Conta…</span>:user?
   <div className="roforge-profile-control"><details ref={menuRef} className="roforge-profile-menu">
    <summary aria-label="Abrir perfil e configurações" title={fullName||user.email||"Minha conta"}><span className="roforge-account-avatar roforge-header-avatar" aria-hidden="true">
     <svg className="roforge-header-avatar-frame" viewBox="0 0 200 200" fill="none" focusable="false">
      <defs><clipPath id={photoClipId}><path d={avatarCutout}/></clipPath></defs>
      <path d={avatarCutout} fill="#2a313a"/>
      {avatar?<image width="200" height="200" href={avatar} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${photoClipId})`}/>:<UserRound x={47} y={47} size={92} color="#cbd5e1" strokeWidth={1.6}/>}
      <path d={avatarCutout} stroke="#cbd5e1" strokeWidth=".7" vectorEffect="non-scaling-stroke"/>
      <path d="M100 4A96 96 0 0 1 196 100V126H126V196H100A96 96 0 0 1 100 4Z" stroke="#cbd5e1" strokeWidth=".55" vectorEffect="non-scaling-stroke"/>
      <path d="M100 9A91 91 0 0 1 191 100V121H121V191H100A91 91 0 0 1 100 9Z" stroke="#94a3b8" strokeWidth=".65" strokeDasharray="6 5" vectorEffect="non-scaling-stroke"/>
      <path className="roforge-header-avatar-inset" d="M148 140H195Q200 140 200 145C200 175.4 175.4 200 145 200H140V148Z" fill="#2a313a" stroke="#cbd5e1" strokeWidth=".85" strokeDasharray="8 6" vectorEffect="non-scaling-stroke"/>
     </svg>
    </span><span className="roforge-profile-name">{fullName||"Perfil"}</span><ChevronDown size={14} className="roforge-profile-chevron"/></summary>
    <div className="roforge-profile-popover" onClick={e=>{if((e.target as Element).closest("a")&&menuRef.current)menuRef.current.open=false;}}>
     <div className="roforge-profile-identity"><strong>{fullName||"Minha conta"}</strong><small>{user.email}</small></div>
     <Link href="/perfil" onPointerEnter={warmProfile} onFocus={warmProfile} onPointerDown={warmProfile}><Settings size={17}/>Meu perfil e configurações</Link>
     <Link href="/perfil?tab=desejos"><Heart size={17}/>Lista de desejos</Link>
     <Link href="/perfil?tab=seguranca"><ShieldCheck size={17}/>Segurança</Link>
     <Link href="/perfil?tab=privacidade"><LockKeyhole size={17}/>Privacidade e dados</Link>
     <ProfileVoiceDev/>
     <AdminHeaderLink/>
     <button type="button" disabled={busy} onClick={()=>void signOut()}><LogOut size={17}/>Sair</button>
    </div>
   </details>
   {cord&&<button type="button" className="roforge-cord-notch" ref={cord.setAnchor} aria-pressed={!cord.hidden} title={cord.hidden?"Revelar corda do tema":"Recolher corda do tema"} aria-label={cord.hidden?"Revelar corda do tema":"Recolher corda do tema"} onClick={cord.toggle}><Grip size={11} aria-hidden="true"/></button>}
   </div>
   :<button type="button" disabled={busy} onClick={()=>void signIn()} aria-label="Login com Google">{inline?<UserRound size={15} aria-hidden="true"/>:<LogIn size={17}/>}<span className="roforge-login-text">{inline?"Login":"Entrar"}</span></button>}
  {error&&<span className="roforge-account-error" role="alert">{error}</span>}
 </div>;
}
