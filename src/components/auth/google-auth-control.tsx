"use client";
import Link from "next/link";
import {useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {LogIn,LogOut,UserRound,Heart,ShieldCheck,LockKeyhole,Settings,ChevronDown,Grip} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useOwnAvatar} from "@/components/profile/use-own-avatar";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {useThemeCord} from "@/components/ui/theme-cord-context";
import {disableGoogleAutoSelect} from "./google-one-tap";
import {suppressGoogleOneTap,clearGoogleOneTapSuppression} from "@/lib/google-one-tap";
import {ProfileVoiceDev} from "./profile-voice-dev";
import {AdminHeaderLink} from "@/components/admin/admin-header-link";
import {AVATAR_BORDER,AVATAR_INNER_PATH,AVATAR_PATH,AVATAR_SURFACE,CORD_TILE_BOX,CORD_TILE_OUTLINE} from "./header-avatar-geometry";

const warmProfile=()=>{void import("@/components/profile/profile-request").then(module=>module.prefetchOwnProfile()).catch(()=>{});};

export function GoogleAuthControl({inline=false}:{inline?:boolean}){
 const {user,loading}=useAuthUser();
 const photoClipId=useId(),menuRef=useRef<HTMLDetailsElement>(null);
 const cord=useThemeCord();
 const controlRef=useRef<HTMLDivElement>(null),headerAvatarRef=useRef<HTMLSpanElement>(null);
 const hasCord=Boolean(cord);
 useLayoutEffect(()=>{
  const holder=controlRef.current,photo=headerAvatarRef.current;
  if(!holder||!photo||!hasCord)return;
  const measure=()=>{
   const outer=holder.getBoundingClientRect(),inner=photo.getBoundingClientRect();
   holder.style.setProperty("--rf-notch-x",`${inner.left-outer.left+inner.width*CORD_TILE_BOX.x/100}px`);
   holder.style.setProperty("--rf-notch-y",`${inner.top-outer.top+inner.height*CORD_TILE_BOX.y/100}px`);
   holder.style.setProperty("--rf-notch-w",`${inner.width*CORD_TILE_BOX.width/100}px`);
   holder.style.setProperty("--rf-notch-h",`${inner.height*CORD_TILE_BOX.height/100}px`);
  };
  measure();
  if(typeof ResizeObserver==="undefined"){window.addEventListener("resize",measure);return ()=>window.removeEventListener("resize",measure);}
  const observer=new ResizeObserver(measure);observer.observe(photo);observer.observe(holder);
  return ()=>observer.disconnect();
 },[loading,user?.id,hasCord]);

 useEffect(()=>{
  const dismiss=(event:PointerEvent)=>{const menu=menuRef.current;if(menu?.open&&event.target instanceof Node&&!menu.contains(event.target))menu.open=false;};
  const escape=(event:KeyboardEvent)=>{const menu=menuRef.current;if(event.key==="Escape"&&menu?.open){menu.open=false;menu.querySelector("summary")?.focus();}};
  document.addEventListener("pointerdown",dismiss);
  document.addEventListener("keydown",escape);
  return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",escape);};
 },[]);
 const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 async function signIn(){
  clearGoogleOneTapSuppression();
  setBusy(true);setError(null);
  const {error:authError}=await supabaseBrowser().auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/auth/callback"+(window.location.pathname==="/equipe"?"?next=%2Fequipe":"")}});
  if(authError)setError("Não foi possível iniciar o login Google: "+authError.message);
  setBusy(false);
 }
 async function signOut(){
  setBusy(true);setError(null);
  suppressGoogleOneTap();
  disableGoogleAutoSelect();
  const {error:authError}=await supabaseBrowser().auth.signOut();
  if(authError){clearGoogleOneTapSuppression();setError("Não foi possível sair: "+authError.message);}
  setBusy(false);
 }
 const metadata=user?.user_metadata as Record<string,unknown>|undefined;
 const fullName=metadata&&(typeof metadata.full_name==="string"?metadata.full_name:typeof metadata.name==="string"?metadata.name:undefined);
 const avatar=useOwnAvatar(user?.id,metadata?.avatar_url);
 return <div className={"roforge-account"+(inline?" account-inline":"")}>
  {loading?<span className="roforge-account-loading" aria-live="polite">Conta…</span>:user?
   <div className="roforge-profile-control" ref={controlRef}><details ref={menuRef} className="roforge-profile-menu" onToggle={e=>{
    if(e.target!==e.currentTarget||e.currentTarget.open)return;
    const voice=e.currentTarget.querySelector<HTMLDetailsElement>(".roforge-profile-voice-dev[open]");
    if(voice)voice.open=false;
   }}>
    <summary aria-label="Abrir perfil e configurações" title={fullName||user.email||"Minha conta"}><span className="roforge-account-avatar roforge-header-avatar" ref={headerAvatarRef} aria-hidden="true">
     <svg className="roforge-header-avatar-frame" viewBox="0 0 100 100" fill="none" focusable="false">
      <defs><clipPath id={photoClipId}><path d={AVATAR_PATH}/></clipPath></defs>
      <path d={AVATAR_PATH} fill={AVATAR_SURFACE}/>
      <g clipPath={`url(#${photoClipId})`}>
       {avatar?<image width="100" height="100" href={avatar} preserveAspectRatio="xMidYMid slice"/>:<UserRound x={26} y={25} size={46} color="#f8fafc" strokeWidth={1.6}/>}
      </g>
      <path d={AVATAR_PATH} stroke={AVATAR_BORDER} strokeWidth=".55" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      <path d={AVATAR_INNER_PATH} stroke={AVATAR_BORDER} strokeWidth=".75" strokeDasharray="1.65 1.25" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      <path className="roforge-account-contour-focus" d={AVATAR_PATH} vectorEffect="non-scaling-stroke"/>
     </svg>
    </span><span className="roforge-profile-name">{fullName||"Perfil"}</span><ChevronDown size={14} className="roforge-profile-chevron"/></summary>
    <div className="roforge-profile-popover" onClick={e=>{if((e.target as Element).closest("a")&&menuRef.current)menuRef.current.open=false;}}>
     <div className="roforge-profile-identity"><strong title={fullName}>{fullName||"Minha conta"}</strong><small title={user.email}>{user.email}</small></div>
     <nav className="roforge-profile-shortcuts" aria-label="Área da conta">
      <Link href="/perfil" aria-label="Meu perfil e configurações" onPointerEnter={warmProfile} onFocus={warmProfile} onPointerDown={warmProfile}><Settings size={15} aria-hidden="true"/>Meu perfil</Link>
      <Link href="/perfil?tab=desejos"><Heart size={15} aria-hidden="true"/>Lista de desejos</Link>
      <Link href="/perfil?tab=seguranca"><ShieldCheck size={15} aria-hidden="true"/>Segurança</Link>
      <Link href="/perfil?tab=privacidade"><LockKeyhole size={15} aria-hidden="true"/>Privacidade e dados</Link>
     </nav>
     <ProfileVoiceDev/>
     <div className="roforge-profile-actions">
      <AdminHeaderLink/>
      <button type="button" disabled={busy} onClick={()=>void signOut()}><LogOut size={15} aria-hidden="true"/>Sair</button>
     </div>
    </div>
   </details>
   {cord&&<button type="button" className="roforge-cord-notch" aria-pressed={!cord.hidden} title={cord.hidden?"Revelar corda do tema":"Recolher corda do tema"} aria-label={cord.hidden?"Revelar corda do tema":"Recolher corda do tema"} onClick={cord.toggle}>
    <span className="roforge-cord-notch-art" ref={cord.setAnchor} aria-hidden="true">
     <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
      <path d={CORD_TILE_OUTLINE} fill={AVATAR_SURFACE} stroke={AVATAR_BORDER} strokeWidth=".67" strokeDasharray="2.5 1.5" vectorEffect="non-scaling-stroke"/>
      <path className="roforge-account-contour-focus" d={CORD_TILE_OUTLINE} vectorEffect="non-scaling-stroke"/>
     </svg>
     <Grip className="roforge-cord-notch-mark" size={10} aria-hidden="true"/>
    </span>
   </button>}
   </div>
   :<button type="button" disabled={busy} onClick={()=>void signIn()} aria-label="Login com Google">{inline?<UserRound size={15} aria-hidden="true"/>:<LogIn size={17}/>}<span className="roforge-login-text">{inline?"Login":"Entrar"}</span></button>}
  {error&&<span className="roforge-account-error" role="alert">{error}</span>}
 </div>;
}
