"use client";
import {FloatingField,FloatingNote} from "@/components/ui/floating-field";
import Link from "next/link";
import {Archive,FileStack,Flag,Inbox,RefreshCw,ShieldAlert,Star,UserCheck,Users,type LucideIcon} from "lucide-react";
import {AuditReport} from "@/components/community/audit-report";
import {useCallback,useState} from "react";
import {AdminSkeleton} from "@/components/admin/admin-skeleton";
import {adminHref,type AdminData,type AdminRow,type DashboardTab} from "@/lib/admin/navigation";
import {roleRank as rank,type StaffRole} from "@/lib/team/role-rules";
import {supabaseBrowser} from "@/lib/supabase/client";

function preview(row:AdminRow){
 return String(row.title??row.display_name??row.role??row.username??row.reason??row.kind??row.action??row.id??row.user_id??"Registro");
}
const adminErrors:Record<string,string>={
 QUARANTINE_FILE_MISSING:"O arquivo não está no armazenamento. Solicite um novo envio ao autor.",
 QUARANTINE_NOT_FOUND:"Arquivo ou publicação não encontrado.",
 QUARANTINE_STORAGE_UNAVAILABLE:"O armazenamento está indisponível. Tente novamente.",
 QUARANTINE_LOOKUP_FAILED:"Não foi possível consultar a publicação.",
 QUARANTINE_MANIFEST_INVALID:"O manifesto não permite reauditoria. Solicite um novo envio.",
 QUARANTINE_INTEGRITY_FAILED:"O arquivo difere do manifesto. Solicite um novo envio.",
 QUARANTINE_LOCATION_INVALID:"A localização do arquivo é inválida.",
 AUDIT_NOT_CLEAN:"A aprovação exige auditoria válida. Reaudite o arquivo ou solicite novo envio.",
 VERSION_AUDIT_NOT_CLEAN:"A versão ainda não tem auditoria válida.",
 VERSION_NOT_PROMOTABLE:"A versão não pode substituir a publicação atual.",
 SECURITY_REVIEW_REQUIRED:"Resolva primeiro o caso de segurança pendente.",
 MODERATION_NOT_PENDING:"Este registro não está mais em revisão.",
 MODERATION_FAILED:"Não foi possível salvar a decisão.",
 REAUDIT_SAVE_FAILED:"Não foi possível salvar a reauditoria.",
 REAUDIT_UNAVAILABLE:"A reauditoria está indisponível. Tente novamente."
};
const metrics:Record<string,{label:string;Icon:LucideIcon}>={
 publications:{label:"Publicações",Icon:FileStack},reviews:{label:"Avaliações",Icon:Star},
 reports:{label:"Denúncias",Icon:Flag},cases:{label:"Casos",Icon:ShieldAlert},
 applications:{label:"Candidaturas",Icon:UserCheck},members:{label:"Equipe",Icon:Users},
};
const str=(v:unknown)=>v===null||v===undefined?"":typeof v==="string"?v:typeof v==="number"?String(v):JSON.stringify(v);
export function AdminDashboard({area,role,initial,target}:{area:DashboardTab;role:StaffRole;initial:AdminData|null;target?:string}){
 const [records,setRecords]=useState<AdminRow[]>(initial?.results??[]);
 const [summary,setSummary]=useState<Record<string,number>>(initial?.counts??{});
 const [hasData,setHasData]=useState(initial!==null);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState(initial===null?"Não foi possível consultar os registros desta aba.":"");
 const [notes,setNotes]=useState("");
 const [userId,setUserId]=useState(target??"");
 const [targetRole,setTargetRole]=useState("reviewer");
 const [hours,setHours]=useState("6");
 const [recruitDraft,setRecruitDraft]=useState<Record<string,string>>({});
 const [announcement,setAnnouncement]=useState({id:"",title:"",body:"",href:"/",active:true,priority:0});
 const request=useCallback(async(method:string,payload?:unknown,query="")=>{
  const {data:{session}}=await supabaseBrowser().auth.getSession();
  if(!session)throw new Error("Sua sessão expirou. Entre novamente.");
  const result=await fetch("/api/v1/admin"+query,{
   method,cache:"no-store",headers:{"Authorization":"Bearer "+session.access_token,...(payload?{"Content-Type":"application/json"}:{})},
   ...(payload?{body:JSON.stringify(payload)}:{})
  });
  const json=await result.json().catch(()=>({error:"INVALID_RESPONSE"}));
  if(!result.ok)throw new Error(adminErrors[String(json.error)]??String(json.error??"HTTP "+result.status));
  return json as {results?:AdminRow[];counts?:Record<string,number>;url?:string;warning?:string;audit_status?:string;antivirus_status?:string};
 },[]);
 const reload=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const data=await request("GET",undefined,"?area="+encodeURIComponent(area));
   setRecords(data.results??[]);setSummary(data.counts??{});setHasData(true);
  }catch(e){setError(e instanceof Error?e.message:"Erro ao carregar dados");}
  finally{setLoading(false);}
 },[area,request]);
 async function run(payload:Record<string,unknown>){
  setBusy(true);setError("");setMessage("");
  try{const result=await request("POST",payload);setMessage(result.warning?"Decisão salva. O registro de auditoria precisa de verificação.":payload.action==="reaudit"?"Reauditoria concluída. Antivírus: "+(result.antivirus_status??"desconhecido")+".":"Operação registrada com sucesso.");await reload();}
  catch(e){setError(e instanceof Error?e.message:"Operação não concluída.");}
  finally{setBusy(false);}
 }
 async function evidence(id:string,stage:"before"|"after"){
  // Open from the click gesture, before the asynchronous signed-URL request.
  const popup=window.open("about:blank","_blank");
  try{
   const data=await request("GET",undefined,"?area=evidence&id="+encodeURIComponent(id)+"&stage="+stage);
   if(!data.url||!/^https:\/\//.test(data.url))throw new Error("URL de evidência inválida");
   if(popup){popup.opener=null;popup.location.replace(data.url);}
   else window.location.assign(data.url);
  }catch(e){popup?.close();setError(e instanceof Error?e.message:"Evidência não disponível");}
 }
 async function quarantine(id:string,type:"submission"|"version",path:string){
  const popup=window.open("about:blank","_blank");
  try{
   const data=await request("GET",undefined,"?area=quarantine&type="+type+"&id="+encodeURIComponent(id)+"&path="+encodeURIComponent(path));
   if(!data.url||!/^https:\/\//.test(data.url))throw new Error("URL de quarentena inválida.");
   if(popup){popup.opener=null;popup.location.replace(data.url);}else window.location.assign(data.url);
  }catch(e){popup?.close();setError(e instanceof Error?e.message:"Arquivo indisponível.");}
 }
 return <div className="admin-tab-content">
   <div className="admin-tab-toolbar"><span className="admin-toolbar-label"><Archive size={15} aria-hidden="true"/>{area==="overview"?"Resumo da operação":"Registros do painel"}</span>
    <button className="admin-refresh" type="button" aria-busy={loading} disabled={loading||busy} onClick={()=>void reload()}><RefreshCw size={15} aria-hidden="true"/>Atualizar</button></div>
   {error&&<p className="admin-alert" role="alert">{error}</p>}
   {message&&<p className="admin-notice" role="status">{message}</p>}
   {loading&&!hasData?<AdminSkeleton area={area}/>:hasData&&area==="overview"?<div className="admin-stat-grid">{Object.entries(summary).map(([key,n])=>{
    const {label,Icon}=metrics[key]??{label:key,Icon:Archive};
    return <div className="admin-stat" key={key}><span className="admin-stat-icon"><Icon size={18} aria-hidden="true"/></span><small>{label}</small><strong>{n}</strong></div>;
   })}</div>:null}
   {area==="bans"&&rank(role)>=2&&<section className="admin-form"><h2>Banir ou desbloquear uma conta</h2><p>Somente contas de cargos inferiores ao seu podem ser penalizadas.</p>
    <FloatingField label="UUID da conta" value={userId} onChange={e=>setUserId(e.target.value)} placeholder="Identificador do usuário"/>
    <FloatingField label="Justificativa" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Motivo documentado"/>
    <label>Duração<select value={hours} onChange={e=>setHours(e.target.value)}><option value="6">6 horas</option><option value="24">24 horas</option><option value="168">7 dias</option><option value="720">30 dias</option><option value="0">Permanente</option></select></label>
    <div className="admin-actions"><button data-admin-tone="danger" disabled={busy||notes.trim().length<12||!userId} onClick={()=>void run({action:"ban",user_id:userId,reason:notes,hours:Number(hours)})}>Aplicar banimento</button>
    <button disabled={busy||notes.trim().length<12||!userId} onClick={()=>void run({action:"unban",user_id:userId,reason:notes})}>Revogar penalidades</button></div></section>}
   {(area==="users"||area==="members")&&rank(role)>=3&&<section className="admin-form"><h2>Atribuir ou remover cargo</h2><p>Os proprietários são protegidos e cargos iguais ou superiores não podem ser alterados.</p>
    <FloatingField label="UUID do usuário" value={userId} onChange={e=>setUserId(e.target.value)} placeholder="UUID do Supabase Auth"/>
    <label>Novo cargo<select value={targetRole} onChange={e=>setTargetRole(e.target.value)}>
     <option value="reviewer">Revisor</option><option value="moderator">Moderador</option>{role==="owner"&&<option value="admin">Administrador</option>}<option value="none">Remover da equipe</option>
    </select></label><button disabled={busy||!userId} onClick={()=>void run({action:"member",user_id:userId,role:targetRole})}>Salvar permissões</button></section>}
   {area==="announcements"&&rank(role)>=3&&<section className="admin-form"><h2>{announcement.id?"Editar anúncio":"Novo anúncio"}</h2>
    <FloatingField label="Título" value={announcement.title} onChange={e=>setAnnouncement({...announcement,title:e.target.value})}/>
    <FloatingNote label="Descrição" rows={3} value={announcement.body} onChange={e=>setAnnouncement({...announcement,body:e.target.value})}/>
    <FloatingField label="Link" value={announcement.href} onChange={e=>setAnnouncement({...announcement,href:e.target.value})}/>
    <FloatingField label="Prioridade" type="number" value={announcement.priority} onChange={e=>setAnnouncement({...announcement,priority:Number(e.target.value)})}/>
    <label className="admin-inline"><input type="checkbox" checked={announcement.active} onChange={e=>setAnnouncement({...announcement,active:e.target.checked})}/> Ativo</label>
    <div className="admin-actions"><button disabled={busy} onClick={()=>void run({action:"announcement",...(announcement.id?{id:announcement.id}:{}),title:announcement.title,body:announcement.body,href:announcement.href,active:announcement.active,priority:announcement.priority})}>Salvar anúncio</button>
    <button onClick={()=>setAnnouncement({id:"",title:"",body:"",href:"/",active:true,priority:0})}>Novo</button></div></section>}
   {["cases","appeals","privacy"].includes(area)&&<section className="admin-form"><FloatingNote label={area==="privacy"?"Resposta ao titular":area==="appeals"?"Resposta ao recurso":"Fundamentação da decisão"} rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Documente o motivo antes de decidir"/></section>}
   {area!=="overview"&&<section className="admin-list"><h2>Registros {records.length?("("+records.length+")"):""}</h2>
    {hasData&&records.length===0&&<div className="admin-empty"><Inbox size={22} aria-hidden="true"/><p>Nenhum registro disponível nesta seção.</p></div>}
    {records.map((row,index)=>{
     const id=str(row.id??row.user_id);
     const state=str(row.status??(row.is_open?"Aberto":row.active?"Ativo":""));
     return <article className="admin-record" key={id||String(index)}>
      <div className="admin-record-head"><strong>{preview(row)}</strong>{state&&<span>{state}</span>}</div>
      <div className="admin-record-meta">
       {["id","user_id","owner_id","submission_id","role","kind","version","created_at","audit_status","username"].filter(k=>row[k]!==undefined).map(k=><span key={k}>{k}: {str(row[k])}</span>)}
      </div>
      {["body","description","reason","motivation","commentary","message","explanation","response"].filter(k=>row[k]!==undefined).map(k=><p key={k}>{str(row[k]).slice(0,900)}</p>)}
      {Boolean(row.gemini_triage)&&<details><summary>Parecer Gemini (consultivo)</summary><pre>{JSON.stringify(row.gemini_triage,null,2)}</pre></details>}
      {Boolean(row.audit_summary)&&<details><summary>Auditoria técnica</summary><AuditReport report={{...((row.audit_summary&&typeof row.audit_summary==="object")?row.audit_summary:{}),audit_status:row.audit_status}}/></details>}
      {rank(role)>=2&&["submissions","versions"].includes(area)&&["blocked","review"].includes(state)&&Array.isArray(row.file_manifest)&&
       <details><summary>Arquivos em quarentena</summary><p>Examine somente em ambiente isolado.</p>
       {(row.file_manifest as Array<{path:string}>).map(f=><button key={f.path} onClick={()=>void quarantine(id,area==="submissions"?"submission":"version",f.path)}>{f.path}</button>)}</details>}
      {area==="openings"&&<div className="admin-actions">
       <input aria-label={"Descrição para "+str(row.role)} value={recruitDraft[str(row.role)]??str(row.description)} onChange={e=>setRecruitDraft({...recruitDraft,[str(row.role)]:e.target.value})}/>
       {rank(role)>=(row.role==="admin"?4:3)&&<button disabled={busy} onClick={()=>void run({action:"opening",role:row.role,is_open:!row.is_open,description:recruitDraft[str(row.role)]??str(row.description)})}>{row.is_open?"Encerrar inscrições":"Abrir inscrições"}</button>}
       {rank(role)>=(row.role==="admin"?4:3)&&<button disabled={busy} onClick={()=>void run({action:"opening",role:row.role,is_open:Boolean(row.is_open),description:recruitDraft[str(row.role)]??str(row.description)})}>Salvar descrição</button>}
      </div>}
      {area==="announcements"&&<div className="admin-actions"><button onClick={()=>setAnnouncement({id,title:str(row.title),body:str(row.body),href:str(row.href),active:Boolean(row.active),priority:Number(row.priority??0)})}>Editar</button>
       <button disabled={busy||!row.active} onClick={()=>void run({action:"announcement",id,title:row.title,body:row.body,href:row.href,active:false,priority:row.priority})}>Desativar</button></div>}
      {area==="applications"&&<div className="admin-actions">{row.status==="pending"?<>
       <button disabled={busy||row.role==="admin"&&role!=="owner"} onClick={()=>void run({action:"application",id,decision:"accept"})}>Aceitar</button>
       <button disabled={busy||row.role==="admin"&&role!=="owner"} onClick={()=>void run({action:"application",id,decision:"reject"})}>Recusar</button>
      </>:row.status==="accepted"&&<button disabled={busy||row.role==="admin"&&role!=="owner"} onClick={()=>void run({action:"application",id,decision:"revoke"})}>Revogar admissão</button>}</div>}
      {["submissions","reviews","versions"].includes(area)&&<div className="admin-actions">
       {area!=="reviews"&&["blocked","review"].includes(state)&&<button disabled={busy} onClick={()=>void run({action:"reaudit",entity:area==="submissions"?"submission":"version",id})}>Reauditar arquivos</button>}
       <button disabled={busy||area!=="reviews"&&row.audit_status==="blocked"} title={row.audit_status==="blocked"?"Reaudite ou solicite novo envio":undefined} onClick={()=>void run({action:"moderate",entity:area==="submissions"?"submission":area==="reviews"?"review":"version",id,decision:"approve"})}>Aprovar</button>
       <button disabled={busy} onClick={()=>void run({action:"moderate",entity:area==="submissions"?"submission":area==="reviews"?"review":"version",id,decision:"reject"})}>Rejeitar</button>
       {area==="reviews"&&<><button onClick={()=>void evidence(id,"before")}>Ver antes</button><button onClick={()=>void evidence(id,"after")}>Ver depois</button></>}
      </div>}
      {area==="cases"&&row.status==="pending"&&<div className="admin-actions">{(["approved","dismissed","malicious"] as const).map(dec=><button key={dec} disabled={busy||notes.trim().length<8} onClick={()=>void run({action:"case",id,decision:dec,notes})}>{({approved:"Liberar",dismissed:"Descartar",malicious:"Confirmar malícia"} as const)[dec]}</button>)}</div>}
      {area==="appeals"&&row.status==="pending"&&<div className="admin-actions"><button disabled={busy||notes.trim().length<10} onClick={()=>void run({action:"appeal",id,decision:"accepted",response:notes})}>Aceitar recurso</button><button disabled={busy||notes.trim().length<10} onClick={()=>void run({action:"appeal",id,decision:"rejected",response:notes})}>Rejeitar recurso</button></div>}
      {area==="privacy"&&["pending","processing"].includes(state)&&<div className="admin-actions">{(["processing","fulfilled","rejected"] as const).map(status=><button key={status} disabled={busy||notes.trim().length<10} onClick={()=>void run({action:"privacy",id,status,reply:notes})}>{({processing:"Em análise",fulfilled:"Atendido",rejected:"Recusar"} as const)[status]}</button>)}</div>}
      {area==="users"&&<div className="admin-actions"><button onClick={()=>setUserId(id)}>Selecionar conta</button><Link href={adminHref("bans",id)} prefetch={false}>Banimentos</Link></div>}
      {area==="members"&&rank(role)>=3&&<div className="admin-actions"><button onClick={()=>setUserId(id)}>Selecionar membro</button></div>}
      {area==="bans"&&Boolean(row.user_id)&&<button onClick={()=>setUserId(str(row.user_id))}>Selecionar conta</button>}
      {area==="reports"&&<Link href={adminHref("cases")} prefetch={false}>Analisar casos de segurança</Link>}
     </article>;
    })}
   </section>}
 </div>;
}
