"use client";
import {FloatingNote,FloatingField} from "@/components/ui/floating-field";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {communityRequest,errorText} from "@/components/community/phase4-client";
type State={warnings:number;banned_until:string|null;permanently_banned:boolean;frozen_case_id:string|null;frozen_since:string|null};
type Case={id:string;submission_id:string|null;accused_id:string|null;reason:string;status:string;created_at:string;resolution_notes:string|null};
type Penalty={id:string;kind:string;warning_number:number;status:string;reason:string;starts_at:string;ends_at:string|null};
type Appeal={id:string;case_id:string|null;penalty_id:string|null;explanation:string;status:string;response:string|null;created_at:string};
type Rights={id:string;user_id:string|null;kind:string;message:string;status:string;created_at:string;reply?:string|null};
export function SecurityCenterPage(){
 const {user,loading}=useAuthUser();
 const [state,setState]=useState<State|null>(null),[penalties,setPenalties]=useState<Penalty[]>([]),[appeals,setAppeals]=useState<Appeal[]>([]);
 const [cases,setCases]=useState<Case[]>([]),[allAppeals,setAllAppeals]=useState<Appeal[]>([]),[rights,setRights]=useState<Rights[]>([]);
 const [chosen,setChosen]=useState(""),[explanation,setExplanation]=useState(""),[selectedCase,setSelectedCase]=useState(""),[caseNotes,setCaseNotes]=useState(""),[decision,setDecision]=useState("approved");
 const [selectedAppeal,setSelectedAppeal]=useState(""),[appealDecision,setAppealDecision]=useState("accepted"),[response,setResponse]=useState("");
 const [reportId,setReportId]=useState(""),[fraudEvidence,setFraudEvidence]=useState(""),[rightsId,setRightsId]=useState(""),[rightsStatus,setRightsStatus]=useState("fulfilled"),[rightsReply,setRightsReply]=useState("");
 const [error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const admin=Boolean(user?.app_metadata?.roforge_role==="admin");
 const load=useCallback(async()=>{
  if(!user)return;
  const own=await communityRequest("/api/v1/community/security/me");
  setState((own.state??null) as State|null);setPenalties((own.penalties??[]) as Penalty[]);setAppeals((own.appeals??[]) as Appeal[]);
  if(user.app_metadata?.roforge_role==="admin"){
   const [c,a,r]=await Promise.all([
    communityRequest("/api/v1/community/security/cases"),
    communityRequest("/api/v1/community/security/appeals"),
    communityRequest("/api/v1/community/privacy/rights/all")
   ]);
   setCases((c.results??[]) as Case[]);setAllAppeals((a.results??[]) as Appeal[]);setRights((r.results??[]) as Rights[]);
  }
 },[user]);
 useEffect(()=>{void load().catch(e=>setError(errorText(e)));},[load]);
 async function act(path:string,method:string,body:unknown){
  setBusy(true);setError("");setMessage("");
  try{const result=await communityRequest(path,method,body);setMessage("Operação registrada. "+String(result.status??""));await load();return true;}
  catch(e){setError(errorText(e));return false;}finally{setBusy(false);}
 }
 async function submitAppeal(e:FormEvent){
  e.preventDefault();if(!chosen)return;
  const [type,id]=chosen.split(":");
  if(await act("/api/v1/community/security/appeals","POST",{[type==="case"?"case_id":"penalty_id"]:id,explanation})){setExplanation("");setChosen("");}
 }
 const isBlocked=Boolean(state?.permanently_banned||state?.frozen_case_id||state?.banned_until&&Date.parse(state.banned_until)>Date.now());
 return <section className="community-section security-dashboard"><h1>Security Center — Roforge</h1>
 <p>Auditorias, denúncias, suspensão preventiva, segurança de arquivos e direito de contestação.</p>
 <p>Auditoria ou selo positivo não garantem que um arquivo seja seguro. Examine os conteúdos em ambiente isolado. <Link href="/legal/seguranca">Política de segurança</Link> · <Link href="/legal/penalidades">Política de penalidades</Link>.</p>
 {error&&<p role="alert" className="community-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {loading?<p>Verificando usuário...</p>:!user?<p>Entre na sua conta para consultar penalidades e apresentar recursos. A <Link href="/legal/moderacao">política de moderação</Link> permanece pública.</p>:<>
 <section className="security-panel"><h2>Situação da minha conta</h2>
 <p>{!state?"Sem restrições registradas.":state.permanently_banned?"Banimento permanente":state.frozen_case_id?"Congelamento preventivo em análise":isBlocked?"Suspensão temporária": "Sem restrição de acesso no momento."}</p>
 <p>Avisos confirmados: <strong>{state?.warnings??0}</strong> · {state?.banned_until?"Prazo: "+new Date(state.banned_until).toLocaleString("pt-BR"):"Sem prazo de banimento ativo"}</p>
 {state?.frozen_case_id&&<p>Processo de revisão: <code>{state.frozen_case_id}</code></p>}
 </section>
 {penalties.length>0&&<section className="security-panel"><h2>Penalidades</h2><ul className="phase4-linked">{penalties.map(p=><li key={p.id}><strong>{p.kind}</strong> · {p.status}<p>{p.reason}</p><small>Aviso {p.warning_number} · {p.ends_at?new Date(p.ends_at).toLocaleString("pt-BR"):"Permanente"}</small></li>)}</ul></section>}
 <section className="security-panel" id="recurso"><h2>Recorrer de suspensão ou banimento</h2>
 <p>Informe o motivo de sua discordância. O recurso será avaliado por responsável autorizado; envio não garante deferimento automático.</p>
 <form className="community-form" onSubmit={e=>void submitAppeal(e)}>
 <label>Decisão a contestar<select value={chosen} onChange={e=>setChosen(e.target.value)} required><option value="">Selecione um caso ou penalidade</option>
 {state?.frozen_case_id&&<option value={"case:"+state.frozen_case_id}>Congelamento / denúncia</option>}
 {penalties.filter(p=>p.status==="active").map(p=><option key={p.id} value={"penalty:"+p.id}>{p.kind} — {p.warning_number}º aviso</option>)}
 </select></label>
 <FloatingNote label="Justificativa e evidências" required minLength={15} maxLength={4000} value={explanation} onChange={e=>setExplanation(e.target.value)} placeholder="Explique os fatos e apresente informações verificáveis."/>
 <button disabled={busy||!chosen} type="submit">Enviar recurso para análise</button></form>
 {appeals.length>0&&<><h3>Meus recursos</h3><ul className="phase4-linked">{appeals.map(a=><li key={a.id}><strong>{a.status}</strong> · {new Date(a.created_at).toLocaleDateString("pt-BR")}<p>{a.explanation}</p>{a.response&&<p>Resposta: {a.response}</p>}</li>)}</ul></>}
 </section>
 {admin&&<section className="security-panel"><h2>Moderação — Casos e congelamentos</h2><p>Decisões precisam de análise humana e justificativa documentada. Um relatório isolado ou falso positivo não justifica penalidade definitiva.</p>
 <ul className="phase4-linked">{cases.filter(c=>c.status==="pending").map(c=><li key={c.id}><strong>{c.reason}</strong><p>Recurso: {c.submission_id??"—"} · Autor: {c.accused_id??"—"}</p>
 <button type="button" onClick={()=>setSelectedCase(c.id)}>Analisar</button></li>)}</ul>
 {selectedCase&&<form className="community-form" onSubmit={e=>{e.preventDefault();void act("/api/v1/community/security/cases/"+selectedCase,"PATCH",{decision,notes:caseNotes}).then(success=>{if(success)setSelectedCase("");});}}>
 <h3>Decisão do processo {selectedCase}</h3>
 <label>Resultado<select value={decision} onChange={e=>setDecision(e.target.value)}><option value="approved">Recurso seguro — restaurar</option><option value="malicious">Malicioso confirmado — bloquear e penalizar</option><option value="dismissed">Remover do catálogo sem punir o autor</option></select></label>
 <FloatingNote label="Justificativa técnica" required minLength={8} maxLength={3000} value={caseNotes} onChange={e=>setCaseNotes(e.target.value)}/>
 <button disabled={busy}>Registrar decisão</button></form>}
 <h2>Moderação de recursos</h2>
 <ul className="phase4-linked">{allAppeals.filter(a=>a.status==="pending").map(a=><li key={a.id}><strong>{a.explanation}</strong><p>{a.case_id??a.penalty_id}</p><button type="button" onClick={()=>setSelectedAppeal(a.id)}>Avaliar recurso</button></li>)}</ul>
 {selectedAppeal&&<form className="community-form" onSubmit={e=>{e.preventDefault();void act("/api/v1/community/security/appeals/"+selectedAppeal,"PATCH",{decision:appealDecision,response}).then(success=>{if(success)setSelectedAppeal("");});}}>
 <label>Decisão<select value={appealDecision} onChange={e=>setAppealDecision(e.target.value)}><option value="accepted">Aceitar recurso</option><option value="rejected">Rejeitar recurso</option></select></label>
 <FloatingNote label="Motivação" required minLength={10} maxLength={3000} value={response} onChange={e=>setResponse(e.target.value)}/><button disabled={busy}>Registrar revisão</button></form>}
 <h2>Investigação de denúncia abusiva</h2>
 <p>O recurso deve ter sido aprovado após análise e a fraude precisa ser comprovada. Denúncias de boa-fé nunca são sancionadas automaticamente.</p>
 <form className="community-form" onSubmit={e=>{e.preventDefault();void act("/api/v1/community/security/report-fraud/"+reportId,"PATCH",{evidence:fraudEvidence}).then(ok=>{if(ok){setReportId("");setFraudEvidence("");}});}}>
 <FloatingField label="ID da denúncia" required value={reportId} onChange={e=>setReportId(e.target.value)} placeholder="UUID da denúncia"/>
 <FloatingNote label="Evidências de fraude deliberada" required minLength={30} maxLength={1600} value={fraudEvidence} onChange={e=>setFraudEvidence(e.target.value)}/>
 <button disabled={busy}>Aplicar sanção após confirmação</button></form>
 <h2>Solicitações LGPD</h2>
 {rights.length?<ul className="phase4-linked">{rights.map(r=><li key={r.id}><strong>{r.kind}</strong> · {r.status}<p>{r.message}</p><button type="button" onClick={()=>setRightsId(r.id)}>Responder solicitação</button></li>)}</ul>:<p>Nenhuma solicitação cadastrada.</p>}
 {rightsId&&<form className="community-form" onSubmit={e=>{e.preventDefault();void act("/api/v1/community/privacy/rights/"+rightsId,"PATCH",{status:rightsStatus,reply:rightsReply}).then(ok=>{if(ok){setRightsId("");setRightsReply("");}});}}>
 <label>Resultado<select value={rightsStatus} onChange={e=>setRightsStatus(e.target.value)}><option value="processing">Em análise</option><option value="fulfilled">Atendida</option><option value="rejected">Indeferida com justificativa</option></select></label>
 <FloatingNote label="Resposta ao titular" required minLength={10} maxLength={3000} value={rightsReply} onChange={e=>setRightsReply(e.target.value)}/>
 <button disabled={busy}>Registrar resposta</button></form>}
 </section>}
 </>}
 </section>;
}
export function ReputationCard({userId}:{userId:string}){
 const [data,setData]=useState<{score:number|null;classification:string;factors:Record<string,number>;approved_publications:number;verified_reviews:number;confirmed_penalties:number}|null>(null);
 useEffect(()=>{let active=true;void communityRequest("/api/v1/community/security/reputation/"+encodeURIComponent(userId)).then(r=>{if(active)setData(r as typeof data);}).catch(()=>{});return()=>{active=false;};},[userId]);
 if(!data||data.score===null||data.approved_publications===0)return null;
 return <section className="security-reputation profile-stream-reveal" aria-label="Reputação pública do autor"><h2>Reputação Roforge</h2><div className="community-row"><strong>{data.score+"/100"}</strong><span>{data.classification.replaceAll("_"," ")}</span></div>
 {Object.entries(data.factors).map(([key,value])=><div className="security-reputation-factor" key={key}><span>{key}</span><progress value={value} max={100} aria-label={key}/><strong>{value}%</strong></div>)}
 <small>Baseado em publicações e sinais verificáveis. Não constitui garantia de segurança.</small></section>;
}
