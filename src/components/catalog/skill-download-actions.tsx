"use client";
import React,{useState} from "react";
import {Download,FileText} from "lucide-react";
import {ConnectedDownload} from "./connected-download";
import type {Availability} from "@/lib/resource-lifecycle";
type Props={kind:"skill"|"agent";slug:string;markdownUrl?:string;hasCompletePackage:boolean;availability?:Availability};

export function SkillDownloadActions({kind,slug,markdownUrl,hasCompletePackage,availability="available"}:Props){
 const [markdown,setMarkdown]=useState(false);
 if(availability!=="available")return null;
 if(kind==="skill"&&(hasCompletePackage||markdownUrl)){
  const md=Boolean(markdownUrl&&(!hasCompletePackage||markdown));
  const href=md?markdownUrl!:"/api/v3/catalog/skill/"+encodeURIComponent(slug)+"/archive";
  const ext=md?".MD":".ZIP";
  return <div className="skill-format" role="group" aria-label="Opções de download">
   <a href={href} download={href.startsWith("/")} target={href.startsWith("http")?"_blank":undefined} rel="noreferrer" aria-label={md?"Baixar SKILL.md":"Baixar pacote .ZIP completo"}>
    <Download size={17}/>Baixar
   </a>
   {hasCompletePackage&&markdownUrl?<button type="button" onClick={()=>setMarkdown(value=>!value)} aria-label={ext+" · mudar para "+(md?".ZIP":".MD")}>
    <span key={ext} aria-live="polite">{ext}</span><span aria-hidden="true">⇄</span>
   </button>:<span>{ext}</span>}
  </div>;
 }
 return <div className="skill-download-actions" aria-label="Opções de download">
  {hasCompletePackage&&<ConnectedDownload href={"/api/v3/catalog/"+kind+"/"+encodeURIComponent(slug)+"/archive"} icon={<Download aria-hidden="true" size={34}/>}/>}
  {markdownUrl&&<a className="skill-download-option" href={markdownUrl} download={markdownUrl.startsWith("/")} target={markdownUrl.startsWith("http")?"_blank":undefined} rel="noreferrer"><FileText size={17}/>{kind==="skill"?"Baixar SKILL.md":"Baixar agente .md"}</a>}
 </div>;
}
