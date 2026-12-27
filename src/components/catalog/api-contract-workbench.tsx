"use client";

import {useEffect,useRef,useState} from "react";
import {Braces,Check,Clipboard,Code2,LockKeyhole,Radio,Terminal,UnfoldVertical} from "lucide-react";
import type {ApiContract,ApiContractPart,ApiField} from "@/lib/api-contract-model";
import {playCatalogFeedback} from "./catalog-feedback";

export function ApiCopy({value,label="Copiar"}:{value:string;label?:string}){
 const [state,setState]=useState<"ready"|"copied"|"error">("ready");
 const reset=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(reset.current)clearTimeout(reset.current);},[]);
 async function copy(){
  try{
   if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);
   else{
    const el=document.createElement("textarea");el.value=value;el.style.position="fixed";el.style.opacity="0";
    document.body.appendChild(el);el.select();
    const ok=document.execCommand("copy");el.remove();
    if(!ok)throw new Error("copy rejected");
   }
   playCatalogFeedback("lock");setState("copied");
  }catch{setState("error");}
  if(reset.current)clearTimeout(reset.current);
  reset.current=setTimeout(()=>setState("ready"),2100);
 }
 return <button type="button" className="rf-api-copy" onClick={()=>void copy()} aria-live="polite">
  {state==="copied"?<Check size={16}/>:<Clipboard size={16}/>}
  <span>{state==="copied"?"Copiado":state==="error"?"Não foi possível copiar":label}</span>
 </button>;
}

function Code({code,label}:{code:string;label:string}){
 return <div className="rf-api-code"><div><span><Code2 size={15}/>{label}</span><ApiCopy value={code}/></div>
  <pre tabIndex={0} aria-label={label}><code>{code}</code></pre></div>;
}
function Fields({fields}:{fields:ApiField[]}){
 return <dl className="rf-api-fields">{fields.map((f,i)=><div key={f.location+":"+f.name+":"+i}>
  <dt><code>{f.name}</code>{f.required&&<em>Obrigatório</em>}</dt>
  <dd><span>{f.location&&f.location+" · "}{f.type}</span>{f.description&&<p>{f.description}</p>}</dd>
 </div>)}</dl>;
}
function Part({part}:{part:ApiContractPart}){
 return <>
  {part.description&&<p className="rf-api-part-description">{part.description}</p>}
  {part.media&&<code className="rf-api-media">{part.media}</code>}
  {part.fields.length>0&&<Fields fields={part.fields}/>}
  {part.example!==undefined&&<Code label="Exemplo do contrato" code={JSON.stringify(part.example,null,2)}/>}
  <details className="rf-api-raw"><summary onClick={()=>playCatalogFeedback("travel")}><UnfoldVertical size={16}/> Ver definição OpenAPI</summary>
   <Code label="JSON do contrato" code={JSON.stringify(part.raw,null,2)}/></details>
 </>;
}

export function ApiContractWorkbench({contract}:{contract:ApiContract}){
 const first=contract.responses.find(x=>/^2\d\d$/.test(x.title))??contract.responses[0];
 const [active,setActive]=useState(first?.title??"");
 const response=contract.responses.find(x=>x.title===active)??first;
 const auth=contract.auth==="required"?"Obrigatória":contract.auth==="optional"?"Opcional":"Não declarada";
 return <section className="rf-api-workbench" aria-label="Contrato da operação">
  <header className="rf-api-workbench-head"><span><Terminal size={16}/> CONTRATO OPENAPI · {contract.version}</span><h2>Mapa da requisição</h2>
   <div className="rf-api-facts">
    <div><Braces size={16}/><span>{contract.parameters.length} parâmetros</span></div>
    <div><LockKeyhole size={16}/><span>Autenticação: {auth}{contract.schemes.length>0&&<small>{contract.schemes.join(" / ")}</small>}</span></div>
    <div><Radio size={16}/><span>{contract.responses.length} respostas documentadas</span></div>
   </div>
  </header>
  <div className="rf-api-columns">
   <section className="rf-api-panel"><div className="rf-api-panel-lead"><span>01 / ENVIO</span><h3>Requisição</h3></div>
    <div className="rf-api-endpoint"><b data-method={contract.method}>{contract.method}</b><code>{contract.endpoint}</code><ApiCopy value={contract.endpoint} label="Copiar rota"/></div>
    {contract.parameters.length>0&&<><h4>Parâmetros</h4><Fields fields={contract.parameters}/></>}
    {contract.request?<><h4>Corpo da requisição</h4><Part part={contract.request}/></>:
     <p className="rf-api-part-description">O contrato não declara corpo para esta operação.</p>}
   </section>
   <section className="rf-api-panel"><div className="rf-api-panel-lead"><span>02 / RETORNO</span><h3>Respostas HTTP</h3></div>
    {response?<><div className="rf-api-statuses" role="group" aria-label="Status HTTP">
     {contract.responses.map(row=><button type="button" key={row.title} aria-pressed={response.title===row.title}
      data-class={row.title[0]} onClick={()=>{if(response.title!==row.title){setActive(row.title);playCatalogFeedback("lock");}}}>{row.title.toUpperCase()}</button>)}
    </div><div className="rf-api-signal" key={response.title} aria-live="polite"><h4>HTTP {response.title.toUpperCase()}</h4><Part part={response}/></div></>:
     <p className="rf-api-part-description">Nenhuma resposta foi declarada neste contrato.</p>}
   </section>
  </div>
 </section>;
}
