"use client";
import {useState} from "react";
import {Check,Copy,Download} from "lucide-react";
export function DirectiveActions({content,downloadUrl}:{content:string;downloadUrl:string}){
  const [feedback,setFeedback]=useState<"idle"|"copied"|"error">("idle");
  async function copy(){try{await navigator.clipboard.writeText(content);setFeedback("copied");}catch{setFeedback("error");}}
  return <div className="directive-actions"><button type="button" className="button-secondary" onClick={copy}>{feedback==="copied"?<Check size={15}/>:<Copy size={15}/>} {feedback==="copied"?"Copiado":feedback==="error"?"Não foi possível copiar":"Copiar texto"}</button><a href={downloadUrl} className="button-secondary" download><Download size={15}/>Baixar .md</a>{feedback==="error"&&<span role="status">Selecione o texto abaixo para copiar manualmente.</span>}</div>;
}
