"use client";
import Link from "next/link";
import {useState} from "react";
import {LogIn,LogOut,UserRound,Heart,ShieldCheck,LockKeyhole,Settings,ChevronDown} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {AdminHeaderLink} from "@/components/admin/admin-header-link";

export function GoogleAuthControl({inline=false}:{inline?:boolean}){
 const {user,loading}=useAuthUser();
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
   <details className="roforge-profile-menu">
    <summary aria-label="Abrir perfil e configurações" title={fullName||user.email||"Minha conta"}><span className="roforge-account-avatar roforge-header-avatar" aria-hidden="true">
     <span className="roforge-header-avatar-main" style={avatar?{backgroundImage:"url("+JSON.stringify(avatar)+")"}:undefined}>{!avatar&&<UserRound size={18}/>}</span>
     <svg className="roforge-header-avatar-frame" viewBox="0 0 200 200" fill="none" focusable="false">
      <path d="M3 3H197V127H127V197H3Z M10 10H190V120H120V190H10Z" stroke="#cbd5e1" strokeWidth=".65" vectorEffect="non-scaling-stroke"/>
      <path d="M17 17H183V113H113V183H17Z" stroke="#94a3b8" strokeWidth=".55" strokeDasharray="7 7" vectorEffect="non-scaling-stroke"/>
     </svg>
     <span className="roforge-header-avatar-inset"/>
    </span><span className="roforge-profile-name">{fullName||"Perfil"}</span><ChevronDown size={14} className="roforge-profile-chevron"/></summary>
    <div className="roforge-profile-popover">
     <div className="roforge-profile-identity"><strong>{fullName||"Minha conta"}</strong><small>{user.email}</small></div>
     <Link href="/perfil"><Settings size={17}/>Meu perfil e configurações</Link>
     <Link href="/perfil?tab=desejos"><Heart size={17}/>Lista de desejos</Link>
     <Link href="/perfil?tab=seguranca"><ShieldCheck size={17}/>Segurança</Link>
     <Link href="/perfil?tab=privacidade"><LockKeyhole size={17}/>Privacidade e dados</Link>
     <AdminHeaderLink/>
     <button type="button" disabled={busy} onClick={()=>void signOut()}><LogOut size={17}/>Sair</button>
    </div>
   </details>
   :<button type="button" disabled={busy} onClick={()=>void signIn()} aria-label="Login com Google">{inline?<UserRound size={15} aria-hidden="true"/>:<LogIn size={17}/>}<span className="roforge-login-text">{inline?"Login":"Entrar"}</span></button>}
  {error&&<span className="roforge-account-error" role="alert">{error}</span>}
 </div>;
}
