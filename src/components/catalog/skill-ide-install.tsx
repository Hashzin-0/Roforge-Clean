"use client";
import {useEffect,useRef,useState} from "react";
import {ChevronDown,Download,ExternalLink,ShieldAlert,FolderOpen,Github} from "lucide-react";
import {PLATFORM_ADAPTERS,type PlatformId} from "@/lib/capabilities/platforms";
import {installSkillDirectory,type SkillFile} from "@/lib/install-skill-directory";
import {requestSkillInstaller} from "@/app/catalogo/skill/install-actions";

function isGithubUrl(value:string){try{const url=new URL(value);return url.protocol==="https:"&&["github.com","www.github.com"].includes(url.hostname);}catch{return false;}}

export function SkillIdeInstall({slug,sourceUrl}:{slug:string;sourceUrl?:string}){
 const details=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  function outside(event:PointerEvent){if(details.current?.open&&!details.current.contains(event.target as Node))details.current.open=false;}
  function escape(event:KeyboardEvent){if(event.key==="Escape"&&details.current?.open){details.current.open=false;details.current.querySelector("summary")?.focus();}}
  document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
 },[]);
 const [platform,setPlatform]=useState<PlatformId>("codex");
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [ready,setReady]=useState<{files:SkillFile[];base64:string}|null>(null);
 const [review,setReview]=useState<string[]|null>(null),[blocked,setBlocked]=useState(false);
 function change(value:PlatformId){setPlatform(value);setBlocked(false);setReady(null);setReview(null);setMessage("");}
 async function prepare(approved=false){
  setBusy(true);setMessage("");
  try{
   const result=await requestSkillInstaller({slug,platform,reviewed:approved});
   if(result.status==="error"){setMessage(result.message);return;}
   if(result.status==="blocked"||result.status==="review"){
    setReview(result.audit.findings.map(f=>f.file+":"+f.line+" · "+f.message));
    setMessage(result.status==="blocked"?"Pacote bloqueado pela auditoria.":"Revise os avisos antes de preparar o instalador.");
    setBlocked(result.status==="blocked");
    return;
   }
   if(result.status!=="ready")return;
   setReady({files:result.files,base64:result.base64});
   setReview(null);setMessage("Pacote preparado. Escolha a pasta do projeto ou baixe o instalador.");
  }catch{setMessage("Não foi possível preparar o instalador.");}
  finally{setBusy(false);}
 }
 async function install(){
  const picker=(window as Window & {showDirectoryPicker?:(options:{mode:"readwrite"})=>Promise<FileSystemDirectoryHandle>}).showDirectoryPicker;
  if(!picker||!ready)return;
  try{
   const root=await picker.call(window,{mode:"readwrite"});
   setBusy(true);
   const path=await installSkillDirectory(root,platform,slug,ready.files);
   setMessage("Skill instalada em "+path+". Reinicie a sessão da IDE para carregá-la.");
  }catch(e){if(e instanceof DOMException&&e.name==="AbortError")return;setMessage(e instanceof Error?e.message:"Falha ao gravar a Skill.");}
  finally{setBusy(false);}
 }
 function download(){
  if(!ready)return;
  const bytes=Uint8Array.from(atob(ready.base64),c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:"application/zip"}));
  const a=document.createElement("a");a.href=url;a.download=slug+"-"+platform+".zip";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  setMessage("Extraia o ZIP e execute python install.py CAMINHO_DO_PROJETO.");
 }
 const selected=PLATFORM_ADAPTERS.find(p=>p.id===platform)!;
 return <div className="skill-install-inline"><details className="skill-ide-install" ref={details}>
  <summary><ChevronDown size={16}/>Instalar via API<span className="skill-typing" aria-hidden="true"><i/><i/><i/></span></summary>
  <div className="skill-ide-options">
   <label className="skill-ide-select">IDE<select disabled={busy} value={platform} onChange={e=>change(e.target.value as PlatformId)}>{PLATFORM_ADAPTERS.filter(p=>p.skill).map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
   <p>Arquivos existentes são preservados.</p>
   <a href={selected.docsUrl} target="_blank" rel="noreferrer">Documentação <ExternalLink size={13}/></a>
   {review&&<div role="alert"><ShieldAlert size={17}/><ul>{review.map((f,i)=><li key={i}>{f}</li>)}</ul></div>}
   {!blocked&&<button type="button" disabled={busy} onClick={()=>void prepare(Boolean(review))}><Download size={16}/>{busy?"Preparando…":review?"Revisei os avisos · preparar":"Preparar pacote"}</button>}
   {ready&&<div className="skill-install-ready">
    {typeof window!=="undefined"&&"showDirectoryPicker" in window&&<button type="button" disabled={busy} onClick={()=>void install()}><FolderOpen size={16}/>Instalar na pasta</button>}
    <button type="button" onClick={download}><Download size={16}/>Baixar ZIP</button>
   </div>}
   {message&&<p role="status">{message}</p>}
  </div>
 </details>{sourceUrl&&isGithubUrl(sourceUrl)&&<a className="skill-git-link" href={sourceUrl} target="_blank" rel="noopener noreferrer"><Github size={16}/>Ver no Git<ExternalLink size={13}/></a>}</div>;
}
