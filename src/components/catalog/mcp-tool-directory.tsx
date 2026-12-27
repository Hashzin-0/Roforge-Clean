"use client";

import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {Braces,ChevronDown,Download,Search,Terminal} from "lucide-react";
import {MCP_TOOLS_RESOURCE,type McpReference,type McpToolPage} from "@/lib/mcp-reference-types";
import {ApiCopy} from "./api-contract-workbench";
import {playCatalogFeedback} from "./catalog-feedback";
const rpcReference=JSON.stringify({jsonrpc:"2.0",id:1,method:"resources/read",params:{uri:MCP_TOOLS_RESOURCE}},null,2);
const groupAll="Todas";
const PAGE_SIZE=24;

function JsonPanel({value,label}:{value:unknown;label:string}){
 const json=JSON.stringify(value,null,2);
 return <div className="rf-api-code"><div><span><Braces size={15}/>{label}</span><ApiCopy value={json}/></div><pre tabIndex={0}><code>{json}</code></pre></div>;
}
function Tool({row,errorGuide}:{row:McpToolPage;errorGuide:McpReference["errorGuide"]}){
 const [opened,setOpened]=useState(false);
 return <details className="rf-api-panel rf-mcp-tool" onToggle={e=>setOpened(e.currentTarget.open)}>
  <summary onClick={()=>playCatalogFeedback("travel")}>
   <div><code>{row.name}</code><p>{row.description}</p></div><ChevronDown size={18} aria-hidden="true"/>
  </summary>
  {opened&&<div className="rf-mcp-sheet">
   <dl className="rf-api-fields">
    <div><dt>Acesso e pré-condições</dt><dd>{row.access}</dd></div>
    <div><dt>Sucesso</dt><dd><code>{row.success}</code></dd></div>
    <div><dt>Erros da ferramenta</dt><dd className="rf-mcp-errors">{row.errors.map(error=><code key={error}>{error}</code>)}</dd></div>
   </dl>
   {row.notes&&<p className="rf-api-part-description">{row.notes}</p>}
   <details className="rf-api-raw"><summary>O que conferir se a chamada falhar</summary>
    <dl className="rf-api-fields">{row.errors.map(code=><div key={code}><dt><code>{code}</code></dt><dd>{errorGuide[code]}</dd></div>)}</dl>
   </details>
   <details className="rf-api-raw"><summary>Schema de entrada anunciado em tools/list</summary><JsonPanel label="JSON Schema" value={row.inputSchema}/></details>
   {row.argumentsExample&&<details className="rf-api-raw"><summary>Exemplo de chamada</summary>
    <JsonPanel label="JSON-RPC 2.0" value={{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:row.name,arguments:row.argumentsExample}}}/>
   </details>}
  </div>}
 </details>;
}
export function McpToolDirectory({reference}:{reference:McpReference}){
 const [query,setQuery]=useState(""),[group,setGroup]=useState(groupAll),[limit,setLimit]=useState(PAGE_SIZE);
 const groups=useMemo(()=>[groupAll,...new Set(reference.tools.map(row=>row.group)).values()], [reference.tools]);
 const term=query.trim().toLocaleLowerCase("pt-BR");
 const filtered=reference.tools.filter(row=>(group===groupAll||row.group===group)&&
  [row.name,row.description,row.group,row.access,...row.errors].join(" ").toLocaleLowerCase("pt-BR").includes(term));
 const [downloadUrl,setDownloadUrl]=useState("");
 useEffect(()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(reference,null,2)+"\n"],{type:"application/json"}));
  setDownloadUrl(url);
  return()=>URL.revokeObjectURL(url);
 },[reference]);
 return <div className="rf-api-directory rf-mcp-reference">
  <section className="rf-api-terminal">
   <div><span><Terminal size={16}/> PROTOCOLO E CONEXÃO</span><h2>Referência do Roforge MCP</h2>
    <p>{reference.transport} Versões: {reference.protocolVersions.join(", ")}.</p></div>
   <div className="rf-api-terminal-command"><code>POST {reference.endpoint}</code><ApiCopy value={reference.endpoint} label="Copiar endpoint"/></div>
   <div className="rf-api-terminal-links">
    {downloadUrl&&<a className="rf-api-copy" href={downloadUrl} download="roforge-mcp-tools.json" onClick={()=>playCatalogFeedback("lock")}><Download size={16}/> Baixar contrato JSON</a>}
    <Link href="/catalogo/diretriz/roforge-mcp-skills">Guia de Skills para agentes</Link>
   </div>
   <details className="rf-api-raw"><summary>Acesso por LLMs e clientes MCP</summary>
    <p>Disponível também em <code>{MCP_TOOLS_RESOURCE}</code> por <code>resources/read</code>. A leitura não chama nenhuma ferramenta.</p>
    <div className="rf-api-terminal-command"><code>resources/read</code><ApiCopy value={rpcReference} label="Copiar chamada JSON-RPC"/></div></details>
  </section>
  <section className="rf-api-operation-map">
   <header className="rf-api-map-title"><span>RESULTADOS &amp; ERROS</span><h2>Como ler a resposta</h2><p>{reference.result}</p></header>
   <details className="rf-api-raw"><summary>Erros de transporte e protocolo</summary>
    <dl className="rf-api-fields">{reference.transportErrors.map(row=><div key={row.code}><dt><code>{row.code}</code></dt><dd>{row.meaning}</dd></div>)}</dl>
   </details>
  </section>
  <section className="rf-api-operation-map">
   <header className="rf-api-map-title"><span>CATÁLOGO DE CONTRATOS</span><h2>{reference.tools.length} ferramentas</h2>
    <p>Abra uma ferramenta para ver a entrada, o acesso, o resultado e as condições de erro.</p></header>
   <div className="rf-api-filters">
    <label><Search size={16}/><span className="sr-only">Buscar ferramenta MCP</span><input type="search" placeholder="Buscar nome, descrição ou erro" value={query} onChange={e=>{setQuery(e.target.value);setLimit(PAGE_SIZE);}}/></label>
    <label><span>Área</span><select value={group} onChange={e=>{setGroup(e.target.value);setLimit(PAGE_SIZE);playCatalogFeedback("travel");}}>
     {groups.map(g=><option key={g}>{g}</option>)}</select></label>
   </div>
   <p role="status" className="rf-api-result">{filtered.length} {filtered.length===1?"ferramenta encontrada":"ferramentas encontradas"}</p>
   <div className="rf-mcp-tool-grid">{filtered.slice(0,limit).map(row=><Tool key={row.name} row={row} errorGuide={reference.errorGuide}/>)}</div>
   {filtered.length>limit&&<button type="button" className="rf-api-copy rf-api-more" onClick={()=>{setLimit(n=>n+PAGE_SIZE);playCatalogFeedback("lock");}}>Mostrar mais ferramentas</button>}
  </section>
  <section className="rf-api-operation-map">
   <header className="rf-api-map-title"><span>DESCOBERTA PROGRESSIVA</span><h2>Capacidades de execute</h2>
    <p>Descreva a capacidade antes de usar execute. Cada contrato também aponta para a API correspondente.</p></header>
   <div className="rf-mcp-tool-grid">{reference.capabilities.map(row=><details className="rf-api-panel rf-mcp-tool" key={row.id}>
    <summary onClick={()=>playCatalogFeedback("travel")}><div><code>{row.id}</code><p>{row.description}</p></div><ChevronDown size={18}/></summary>
    <div className="rf-mcp-sheet"><dl className="rf-api-fields">
     <div><dt>Rota de referência</dt><dd><code>{row.method} {row.path}</code></dd></div>
     <div><dt>Entrada</dt><dd><code>{row.input}</code></dd></div>
     <div><dt>Saída</dt><dd>{row.success}</dd></div>
     {row.errors.length>0&&<div><dt>Erros</dt><dd className="rf-mcp-errors">{row.errors.map(code=><code key={code}>{code}</code>)}</dd></div>}
    </dl></div>
   </details>)}</div>
  </section>
 </div>;
}
