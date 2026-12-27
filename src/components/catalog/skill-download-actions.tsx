"use client";
import React,{useState} from "react";
import {BeveledTabStroke} from "./beveled-tab-stroke";
import {Download} from "lucide-react";
import type {Availability} from "@/lib/resource-lifecycle";
type Props={kind:"skill"|"agent";slug:string;markdownUrl?:string;hasCompletePackage:boolean;availability?:Availability};

export function SkillDownloadActions({kind,slug,markdownUrl,hasCompletePackage,availability="available"}:Props){
 const [markdown,setMarkdown]=useState(false);
 if(availability!=="available")return null;
 if(hasCompletePackage||markdownUrl){
  const md=Boolean(markdownUrl&&(!hasCompletePackage||markdown));
  const href=md?markdownUrl!:"/api/v3/catalog/"+kind+"/"+encodeURIComponent(slug)+"/archive";
  const ext=md?".MD":".ZIP",format=md?"md":"zip";
  return <div className="skill-format" role="group" aria-label="Opções de download">
   <a href={href} download={href.startsWith("/")} target={href.startsWith("http")?"_blank":undefined} rel="noreferrer" aria-label={md?(kind==="skill"?"Baixar SKILL.md":"Baixar agente .md"):"Baixar pacote .ZIP completo"}>
    <Download size={17}/>Baixar<BeveledTabStroke corners="start" outer/>
   </a>
   {hasCompletePackage&&markdownUrl?<button type="button" data-download-format={format} onClick={()=>setMarkdown(value=>!value)} aria-label={ext+" · mudar para "+(md?".ZIP":".MD")}>
    <span key={ext} aria-live="polite">{ext}</span><span aria-hidden="true">⇄</span><BeveledTabStroke corners="end" outer/>
   </button>:<span data-download-format={format}>{ext}<BeveledTabStroke corners="end" outer/></span>}
  </div>;
 }
 return null;
}
