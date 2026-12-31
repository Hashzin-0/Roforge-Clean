"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {usePathname} from "next/navigation";
import {communityRequest} from "@/components/community/phase4-client";
import {supabaseBrowser} from "@/lib/supabase/client";
const KEY="roforge-privacy-consent-v1";
type Choice={analytics:boolean;personalization:boolean;version:string};
function readChoice():Choice|null{
 try{const raw=localStorage.getItem(KEY);if(!raw)return null;
  const json=JSON.parse(raw) as Choice;
  return json.version==="2026-12-13"&&typeof json.analytics==="boolean"&&typeof json.personalization==="boolean"?json:null;
 }catch{return null;}
}
export function PrivacyConsentBanner(){
 const {user}=useAuthUser();const [ready,setReady]=useState(false),[visible,setVisible]=useState(false),[analytics,setAnalytics]=useState(false),[personalization,setPersonalization]=useState(false);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{const stored=readChoice();if(stored){setAnalytics(stored.analytics);setPersonalization(stored.personalization);}else setVisible(true);setReady(true);},[]);
 async function save(a:boolean,p:boolean){
  if(busy)return;
  setBusy(true);
  const consent:Choice={analytics:a,personalization:p,version:"2026-12-13"};
  localStorage.setItem(KEY,JSON.stringify(consent));setAnalytics(a);setPersonalization(p);setVisible(false);
  if(user)try{await communityRequest("/api/v1/community/privacy/choices","PUT",{analytics:a,personalization:p});}catch{/* Salvo localmente; o painel permite sincronizar depois. */}
  setBusy(false);
 }
 if(!ready||!visible)return null;
 return <aside className="privacy-consent-banner" role="dialog" aria-modal="false" aria-label="Preferências de privacidade">
  <h2>Privacidade e cookies do Roforge</h2>
  <p>Utilizamos autenticação e armazenamento essenciais para a plataforma. Análise e personalização opcionais ficam desativadas até sua escolha. <Link href="/legal?tab=privacidade">Política de privacidade</Link> · <Link href="/legal?tab=cookies">Cookies</Link></p>
  <p>Na virada, efeitos sonoros são opcionais e pedem autorização separada. Saiba mais nos <Link href="/legal?tab=termos">Termos de uso</Link>.</p>
  <label><input type="checkbox" checked disabled/> Essenciais (obrigatórios)</label>
  <label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/> Análise opcional</label>
  <label><input type="checkbox" checked={personalization} onChange={e=>setPersonalization(e.target.checked)}/> Personalização opcional</label>
  <div className="community-row">
   <button type="button" disabled={busy} onClick={()=>void save(false,false)}>Rejeitar opcionais</button>
   <button type="button" disabled={busy} onClick={()=>void save(analytics,personalization)}>Salvar escolhas</button>
   <button type="button" disabled={busy} onClick={()=>void save(true,true)}>Aceitar todos</button>
  </div>
  <small>Você poderá modificar ou revogar essas opções em <Link href="/perfil?tab=privacidade">Privacidade e dados</Link>.</small>
 </aside>;
}
export function AccountRestrictionOverlay(){
 const {user}=useAuthUser();const pathname=usePathname();const [state,setState]=useState<{warnings:number;banned_until:string|null;permanently_banned:boolean;frozen_case_id:string|null}|null>(null);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{
  if(!user){setState(null);return;}
  let cancelled=false;
  async function check(){
   try{const res=await communityRequest("/api/v1/community/security/me");
    if(!cancelled)setState((res.state??null) as typeof state);}catch{/* Fail-closed enforced independently in API; no client-side bypass privilege. */}
  }
  void check();
  const interval=setInterval(()=>{setNow(Date.now());void check();},60000);
  return()=>{cancelled=true;clearInterval(interval);};
 },[user]);
 if(!user||!state||pathname === "/perfil"||pathname.startsWith("/legal"))return null;
 const restricted=state.permanently_banned||!!state.frozen_case_id||!!state.banned_until&&Date.parse(state.banned_until)>now;
 if(!restricted)return null;
 return <div className="security-lock-overlay" role="alertdialog" aria-modal="true" aria-label="Conta com acesso restrito">
  <div className="security-lock-card"><h2>{state.permanently_banned?"Banimento permanente":state.frozen_case_id?"Conta congelada para análise":"Conta temporariamente suspensa"}</h2>
   <p>Não é permitido realizar publicações, avaliações, Hypes, comentários, downloads privados ou alterações enquanto a restrição estiver ativa. Você pode consultar informações e recorrer.</p>
   {state.banned_until&&!state.permanently_banned&&<p><strong>Até:</strong> {new Date(state.banned_until).toLocaleString("pt-BR")}</p>}
   <p><strong>Avisos confirmados:</strong> {state.warnings}</p>
   <div className="community-row"><Link href="/perfil?tab=seguranca">Recorrer</Link><Link href="/perfil?tab=privacidade">Meus dados e exclusão de conta</Link>
   <button type="button" onClick={()=>void supabaseBrowser().auth.signOut().then(()=>window.location.assign("/"))}>Sair da conta</button></div>
  </div>
 </div>;
}
export function SiteLegalFooter(){
 const path=usePathname();
 // Engines has its own viewport-sized shell. An appended document footer
 // overlaps that canvas instead of sitting below an ordinary page.
 if(path==="/engines"||path?.startsWith("/engines/"))return null;
 return <footer className="legal-site-footer" aria-label="Links legais">
 <Link href="/legal">Políticas e regras</Link>
 <Link href="/legal?tab=termos">Termos de uso</Link>
 <Link href="/legal?tab=privacidade">Privacidade</Link>
 <Link href="/legal?tab=cookies">Cookies</Link>
 <Link href="/perfil?tab=seguranca">Segurança</Link>
 <Link href="/perfil?tab=privacidade">Excluir conta / meus dados</Link>
 </footer>;
}

export function TermsAcceptanceBanner(){
 const {user}=useAuthUser();const pathname=usePathname();
 const [accepted,setAccepted]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  if(!user){setAccepted(null);return;}
  let active=true;
  void communityRequest("/api/v1/community/privacy/choices").then(data=>{
   if(active)setAccepted((data.choices as {terms_version?:string}|undefined)?.terms_version==="2026-12-13");
  }).catch(()=>{if(active)setAccepted(null);});
  return()=>{active=false;};
 },[user]);
 async function accept(){
  setBusy(true);setError("");
  try{await communityRequest("/api/v1/community/privacy/terms","POST",{accepted:true});setAccepted(true);}
  catch(e){setError(e instanceof Error?e.message:"Falha no aceite.");}finally{setBusy(false);}
 }
 if(!user||accepted!==false||pathname.startsWith("/legal")||pathname === "/perfil")return null;
 return <aside className="privacy-terms-banner" role="dialog" aria-modal="false" aria-label="Aceite de termos"><h2>Novas regras do Roforge</h2>
 <p>Antes de enviar contribuições ou interagir, leia os <Link href="/legal?tab=termos">Termos de uso</Link> e a <Link href="/legal?tab=privacidade">Política de privacidade</Link>. O aceite dos termos é independente de consentimentos opcionais.</p>
 <button type="button" disabled={busy} onClick={()=>void accept()}>Li e aceito os termos</button>{error&&<p role="alert">{error}</p>}</aside>;
}
