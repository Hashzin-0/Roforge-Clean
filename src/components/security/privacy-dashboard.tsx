"use client";
import {FloatingNote,FloatingField} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {supabaseBrowser} from "@/lib/supabase/client";
import {communityRequest,errorText} from "@/components/community/phase4-client";
type PrivacyChoices={analytics:boolean;personalization:boolean;terms_version:string|null};
type RightsRequest={id:string;kind:string;message:string;status:string;created_at:string;reply:string|null};
export function PrivacyDashboard(){
 const {user,loading}=useAuthUser();
 const [choices,setChoices]=useState<PrivacyChoices>({analytics:false,personalization:false,terms_version:null});
 const [anonymousChoices,setAnonymousChoices]=useState({analytics:false,personalization:false});
 useEffect(()=>{try{const raw=localStorage.getItem("roforge-privacy-consent-v1");if(raw){const existing=JSON.parse(raw) as {analytics?:boolean;personalization?:boolean};setAnonymousChoices({analytics:existing.analytics===true,personalization:existing.personalization===true});}}catch{}},[]);
 const [error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[challenge,setChallenge]=useState(""),[confirmation,setConfirmation]=useState(""),[removePublic,setRemovePublic]=useState(true);
 const [rightsKind,setRightsKind]=useState("access"),[rightsMessage,setRightsMessage]=useState(""),[rights,setRights]=useState<RightsRequest[]>([]);
 const load=useCallback(async()=>{
  if(!user)return;
  const [prefs,requests]=await Promise.all([
   communityRequest("/api/v1/community/privacy/choices"),
   communityRequest("/api/v1/community/privacy/rights")
  ]);
  setChoices(current => (prefs.choices ?? current) as PrivacyChoices);
  setRights((requests.results??[]) as RightsRequest[]);
 },[user]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 async function save(){
  setBusy(true);setError("");setMessage("");
  try{
   await communityRequest("/api/v1/community/privacy/choices","PUT",{analytics:choices.analytics,personalization:choices.personalization});
   localStorage.setItem("roforge-privacy-consent-v1",JSON.stringify({analytics:choices.analytics,personalization:choices.personalization,version:"2026-12-13"}));
   setMessage("Preferências atualizadas e consentimentos opcionais sincronizados.");
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function terms(){
  setBusy(true);setError("");
  try{await communityRequest("/api/v1/community/privacy/terms","POST",{accepted:true});setChoices(x=>({...x,terms_version:"2026-12-13"}));setMessage("Aceite dos termos registrado.");}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function download(){
  setBusy(true);setError("");
  try{
   const data=await communityRequest("/api/v1/community/privacy/export");
   const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
   const url=URL.createObjectURL(blob),link=document.createElement("a");
   link.href=url;link.download="roforge-meus-dados.json";link.click();URL.revokeObjectURL(url);
   setMessage("Arquivo de exportação gerado localmente.");
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function askRights(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");
  try{
   await communityRequest("/api/v1/community/privacy/rights","POST",{kind:rightsKind,message:rightsMessage});
   setRightsMessage("");setMessage("Solicitação registrada para análise.");await load();
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function prepareDeletion(){
  setError("");setMessage("");setBusy(true);
  try{const data=await communityRequest("/api/v1/community/privacy/delete-challenge","POST",{});setChallenge(String(data.challenge));}
  catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 async function deleteAccount(e:FormEvent){
  e.preventDefault();if(!window.confirm("Confirma a exclusão IRREVERSÍVEL da sua conta do Roforge?"))return;
  setBusy(true);setError("");
  try{
   const outcome=await communityRequest("/api/v1/community/privacy/account","DELETE",{
    confirmation:confirmation,challenge,remove_public_content:removePublic
   });
   if(outcome.deleted){await supabaseBrowser().auth.signOut();window.location.assign("/?conta_excluida=1");}
  }catch(e){setError(errorText(e));}finally{setBusy(false);}
 }
 return <section className="community-section security-dashboard"><h1>Privacidade, consentimento e meus dados</h1>
 <p>Controle suas preferências, solicite informações, exporte ou exclua sua conta. <Link href="/legal/dados">Leia a política de gestão de dados</Link>.</p>
 {loading?<p>Verificando autenticação...</p>:!user?<div className="security-panel"><h2>Preferências para visitantes</h2>
 <p>Você pode revogar cookies opcionais mesmo sem entrar na conta. Para exportar e excluir dados da conta, faça login. Consulte as <Link href="/legal">políticas</Link>.</p>
 <label><input type="checkbox" checked={anonymousChoices.analytics} onChange={e=>setAnonymousChoices(x=>({...x,analytics:e.target.checked}))}/> Analytics opcionais</label>
 <label><input type="checkbox" checked={anonymousChoices.personalization} onChange={e=>setAnonymousChoices(x=>({...x,personalization:e.target.checked}))}/> Personalização opcional</label>
 <button type="button" onClick={()=>{localStorage.setItem("roforge-privacy-consent-v1",JSON.stringify({...anonymousChoices,version:"2026-12-13"}));setMessage("Preferências locais salvas ou revogadas.");}}>Salvar preferências locais</button>
 {message&&<p role="status">{message}</p>}
 </div>:<>
 {error&&<p className="community-error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 <section className="security-panel"><h2>Consentimentos opcionais</h2>
 <label><input type="checkbox" disabled checked/> Cookies essenciais: autenticação e segurança</label>
 <label><input type="checkbox" checked={choices.analytics} onChange={e=>setChoices(x=>({...x,analytics:e.target.checked}))}/> Dados analíticos opcionais</label>
 <label><input type="checkbox" checked={choices.personalization} onChange={e=>setChoices(x=>({...x,personalization:e.target.checked}))}/> Personalização opcional</label>
 <button type="button" disabled={busy} onClick={()=>void save()}>Salvar e revogar preferências</button>
 <p>Tratamentos necessários à segurança, execução dos serviços e obrigações legais não são automaticamente desligados pela retirada de consentimentos opcionais.</p></section>
 <section className="security-panel"><h2>Termos de uso</h2>
 <p>{choices.terms_version?"Versão aceita: "+choices.terms_version:"Você ainda não registrou o aceite da versão atual."}</p>
 <p><Link href="/legal/termos">Ler termos de uso</Link></p>
 <button type="button" disabled={busy} onClick={()=>void terms()}>Li e aceito os termos atuais</button></section>
 <section className="security-panel"><h2>Exportar meus dados</h2>
 <p>Exporte seu perfil e os registros pessoais disponíveis em formato JSON, sem conceder acesso a terceiros.</p><button type="button" disabled={busy} onClick={()=>void download()}>Baixar arquivo dos meus dados</button></section>
 <section className="security-panel"><h2>Exercer direitos da LGPD</h2>
 <form className="community-form" onSubmit={e=>void askRights(e)}><label>Assunto<select value={rightsKind} onChange={e=>setRightsKind(e.target.value)}>
 {Object.entries({access:"Acesso",correction:"Correção",portability:"Portabilidade",opposition:"Oposição",erasure:"Eliminação",review:"Revisão de decisão",other:"Outros"}).map(([k,v])=><option key={k} value={k}>{v}</option>)}
 </select></label><FloatingNote label="Descreva sua solicitação" required minLength={10} maxLength={4000} value={rightsMessage} onChange={e=>setRightsMessage(e.target.value)}/>
 <button type="submit" disabled={busy}>Enviar solicitação</button></form>
 {rights.length>0&&<ul className="phase4-linked">{rights.map(r=><li key={r.id}><strong>{r.kind}</strong> · {r.status}<p>{r.message}</p>{r.reply&&<p>Resposta: {r.reply}</p>}</li>)}</ul>}</section>
 <section className="security-panel security-danger"><h2>Excluir minha conta definitivamente</h2>
 <p>A exclusão remove sua conta de autenticação, projetos privados, preferências e dados pessoais identificáveis sob controle direto do Roforge, ressalvadas hipóteses legalmente exigidas de conservação.</p>
 <p>Você poderá optar por remover também seus materiais públicos do catálogo. Se mantidos, materiais aprovados anteriormente poderão permanecer publicados sem vínculo de autoria pessoal. Cópias independentes em posse de terceiros não podem ser apagadas por esta ação.</p>
 <label><input type="checkbox" checked={removePublic} onChange={e=>setRemovePublic(e.target.checked)}/> Remover também minhas publicações e coleções públicas da plataforma</label>
 {!challenge?<button type="button" disabled={busy} onClick={()=>void prepareDeletion()}>Iniciar exclusão de conta</button>:<form className="community-form" onSubmit={e=>void deleteAccount(e)}>
 <p>Confirmação de segurança válida por dez minutos:</p><code className="security-challenge">{challenge}</code>
 <FloatingField label="Digite EXCLUIR MINHA CONTA" required value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off"/>
 <button className="security-delete" type="submit" disabled={busy||confirmation!=="EXCLUIR MINHA CONTA"}>Excluir conta e dados</button></form>}
 </section>
 </>}
 </section>;
}
