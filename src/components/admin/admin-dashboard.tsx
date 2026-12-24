"use client";
import Link from "next/link";
import {AuditReport} from "@/components/community/audit-report";
import {useCallback,useEffect,useMemo,useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
type Role="owner"|"admin"|"moderator"|"reviewer";
type Row=Record<string,unknown>;
const label:Record<string,string>={owner:"Proprietário",admin:"Administrador",moderator:"Moderador",reviewer:"Revisor"};
const items=[
 ["overview","Visão geral",1],["submissions","Publicações",1],["reviews","Avaliações",1],
 ["versions","Versões",1],["cases","Casos de segurança",2],["appeals","Recursos",2],["reports","Denúncias",2],
 ["bans","Banimentos",2],["users","Usuários",3],["members","Equipe",3],
 ["applications","Candidaturas",3],["openings","Processos seletivos",3],["announcements","Anúncios",3],
 ["training","Treinamento IA",3],["privacy","Privacidade",3],["logs","Auditoria",3]
] as const;
const rank=(r:Role)=>r==="owner"?4:r==="admin"?3:r==="moderator"?2:1;
function preview(row:Row){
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
const str=(v:unknown)=>v===null||v===undefined?"":typeof v==="string"?v:typeof v==="number"?String(v):JSON.stringify(v);
export function AdminDashboard({area,role}:{area:string;role:Role}){
 const [records,setRecords]=useState<Row[]>([]);
 const [summary,setSummary]=useState<Record<string,number>>({});
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const [notes,setNotes]=useState("");
 const [userId,setUserId]=useState("");
 const [targetRole,setTargetRole]=useState("reviewer");
 const [hours,setHours]=useState("6");
 const [recruitDraft,setRecruitDraft]=useState<Record<string,string>>({});
 const [announcement,setAnnouncement]=useState({id:"",title:"",body:"",href:"/",active:true,priority:0});
 const access=useMemo(()=>items.filter(([, ,minimum])=>rank(role)>=minimum),[role]);
 const request=useCallback(async(method:string,payload?:unknown,query="")=>{
  const {data:{session}}=await supabaseBrowser().auth.getSession();
  if(!session)throw new Error("Sua sessão expirou. Entre novamente.");
  const result=await fetch("/api/v1/admin"+query,{
   method,cache:"no-store",headers:{"Authorization":"Bearer "+session.access_token,...(payload?{"Content-Type":"application/json"}:{})},
   ...(payload?{body:JSON.stringify(payload)}:{})
  });
  const json=await result.json().catch(()=>({error:"INVALID_RESPONSE"}));
  if(!result.ok)throw new Error(adminErrors[String(json.error)]??String(json.error??"HTTP "+result.status));
  return json as {results?:Row[];counts?:Record<string,number>;url?:string;warning?:string;audit_status?:string;antivirus_status?:string};
 },[]);
 const reload=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const data=await request("GET",undefined,"?area="+encodeURIComponent(area));
   setRecords(data.results??[]);setSummary(data.counts??{});
  }catch(e){setError(e instanceof Error?e.message:"Erro ao carregar dados");}
  finally{setLoading(false);}
 },[area,request]);
 useEffect(()=>{void reload();},[reload]);
 useEffect(()=>{
  if(area==="bans"){
   const target=new URLSearchParams(window.location.search).get("user");
   if(target&&/^[0-9a-f-]{36}$/i.test(target))setUserId(target);
  }
 },[area]);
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
 const heading=access.find(([key])=>key===area)?.[1]??"Visão geral";
 return <div className="admin-shell">
  <aside className="admin-sidebar"><Link href="/" className="admin-brand">ROFORGE <span>ADMIN</span></Link>
   <p>Conectado como <b>{label[role]}</b></p>
   <nav aria-label="Navegação administrativa">{access.map(([key,title])=><Link key={key} className={area===key?"selected":""} href={key==="overview"?"/admin":"/admin/"+key}>{title}</Link>)}</nav>
   <Link href="/" className="admin-back">Voltar ao site</Link>
  </aside>
  <main className="admin-main"><div className="admin-page-heading"><div><span className="admin-kicker">CENTRAL DE GESTÃO</span><h1>{heading}</h1><p>Operações protegidas, com histórico de decisões e controle por cargo.</p></div><button disabled={loading||busy} onClick={()=>void reload()}>Atualizar</button></div>
   {error&&<p className="admin-alert" role="alert">{error}</p>}
   {message&&<p className="admin-notice" role="status">{message}</p>}
   {loading?<p className="admin-wait">Carregando dados autorizados…</p>:area==="overview"?<div className="admin-stat-grid">{Object.entries(summary).map(([key,n])=><div className="admin-stat" key={key}><small>{({publications:"Publicações",reviews:"Avaliações",reports:"Denúncias",cases:"Casos",applications:"Candidaturas",members:"Equipe"} as Record<string,string>)[key]??key}</small><strong>{n}</strong></div>)}</div>:null}
   {area==="bans"&&rank(role)>=2&&<section className="admin-form"><h2>Banir ou desbloquear uma conta</h2><p>Somente contas de cargos inferiores ao seu podem ser penalizadas.</p>
    <label>UUID da conta<input value={userId} onChange={e=>setUserId(e.target.value)} placeholder="Identificador do usuário"/></label>
    <label>Justificativa<input value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Motivo documentado"/></label>
    <label>Duração<select value={hours} onChange={e=>setHours(e.target.value)}><option value="6">6 horas</option><option value="24">24 horas</option><option value="168">7 dias</option><option value="720">30 dias</option><option value="0">Permanente</option></select></label>
    <div className="admin-actions"><button disabled={busy||notes.trim().length<12||!userId} onClick={()=>void run({action:"ban",user_id:userId,reason:notes,hours:Number(hours)})}>Aplicar banimento</button>
    <button disabled={busy||notes.trim().length<12||!userId} onClick={()=>void run({action:"unban",user_id:userId,reason:notes})}>Revogar penalidades</button></div></section>}
   {(area==="users"||area==="members")&&rank(role)>=3&&<section className="admin-form"><h2>Atribuir ou remover cargo</h2><p>Os proprietários são protegidos e cargos iguais ou superiores não podem ser alterados.</p>
    <label>UUID do usuário<input value={userId} onChange={e=>setUserId(e.target.value)} placeholder="UUID do Supabase Auth"/></label>
    <label>Novo cargo<select value={targetRole} onChange={e=>setTargetRole(e.target.value)}>
     <option value="reviewer">Revisor</option><option value="moderator">Moderador</option>{role==="owner"&&<option value="admin">Administrador</option>}<option value="none">Remover da equipe</option>
    </select></label><button disabled={busy||!userId} onClick={()=>void run({action:"member",user_id:userId,role:targetRole})}>Salvar permissões</button></section>}
   {area==="announcements"&&rank(role)>=3&&<section className="admin-form"><h2>{announcement.id?"Editar anúncio":"Novo anúncio"}</h2>
    <label>Título<input value={announcement.title} onChange={e=>setAnnouncement({...announcement,title:e.target.value})}/></label>
    <label>Descrição<textarea rows={3} value={announcement.body} onChange={e=>setAnnouncement({...announcement,body:e.target.value})}/></label>
    <label>Link<input value={announcement.href} onChange={e=>setAnnouncement({...announcement,href:e.target.value})}/></label>
    <label>Prioridade<input type="number" value={announcement.priority} onChange={e=>setAnnouncement({...announcement,priority:Number(e.target.value)})}/></label>
    <label className="admin-inline"><input type="checkbox" checked={announcement.active} onChange={e=>setAnnouncement({...announcement,active:e.target.checked})}/> Ativo</label>
    <div className="admin-actions"><button disabled={busy} onClick={()=>void run({action:"announcement",...(announcement.id?{id:announcement.id}:{}),title:announcement.title,body:announcement.body,href:announcement.href,active:announcement.active,priority:announcement.priority})}>Salvar anúncio</button>
    <button onClick={()=>setAnnouncement({id:"",title:"",body:"",href:"/",active:true,priority:0})}>Novo</button></div></section>}
   {["cases","appeals","privacy"].includes(area)&&<section className="admin-form"><label>{area==="privacy"?"Resposta ao titular":area==="appeals"?"Resposta ao recurso":"Fundamentação da decisão"}<textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Documente o motivo antes de decidir"/></label></section>}
   {area!=="overview"&&<section className="admin-list"><h2>Registros {records.length?("("+records.length+")"):""}</h2>
    {!loading&&records.length===0&&<p>Nenhum registro disponível nesta seção.</p>}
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
      {area==="users"&&<div className="admin-actions"><button onClick={()=>setUserId(id)}>Selecionar conta</button><Link href={"/admin/bans?user="+encodeURIComponent(id)}>Banimentos</Link></div>}
      {area==="members"&&rank(role)>=3&&<div className="admin-actions"><button onClick={()=>setUserId(id)}>Selecionar membro</button></div>}
      {area==="bans"&&Boolean(row.user_id)&&<button onClick={()=>setUserId(str(row.user_id))}>Selecionar conta</button>}
      {area==="reports"&&<Link href="/admin/cases">Analisar casos de segurança</Link>}
     </article>;
    })}
   </section>}
  </main>
 </div>;
}
