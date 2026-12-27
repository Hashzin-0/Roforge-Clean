"use client";

import {useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,BookOpen,Braces,ListFilter,Search,Terminal} from "lucide-react";
import {ApiCopy} from "./api-contract-workbench";
import {playCatalogFeedback} from "./catalog-feedback";

export type DirectoryOperation={slug:string;title:string;method:string;endpoint:string;version:string;category:string};
const collator=new Intl.Collator("pt-BR",{numeric:true});
const PAGE_SIZE=24;
const quickStart="curl -sS https://roforge.vercel.app/api/v0/health";

export function ApiDirectory({operations}:{operations:DirectoryOperation[]}){
 const [query,setQuery]=useState(""),[version,setVersion]=useState("all"),[limit,setLimit]=useState(PAGE_SIZE);
 const versions=useMemo(()=>[...new Set(operations.map(row=>row.version))].sort(collator.compare),[operations]);
 const term=query.trim().toLocaleLowerCase("pt-BR");
 const filtered=useMemo(()=>operations.filter(x=>(version==="all"||x.version===version)&&
  [x.title,x.endpoint,x.method,x.category].join(" ").toLocaleLowerCase("pt-BR").includes(term)),[operations,version,term]);
 return <div className="rf-api-directory">
  <section className="rf-api-terminal" aria-label="Primeiro teste de conexão">
   <div><span><Terminal size={16}/> PONTO DE PARTIDA</span><h2>Teste a conexão.</h2><p>Este exemplo de leitura consulta a saúde da API. Nada é executado nesta página.</p></div>
   <div className="rf-api-terminal-command"><code>{quickStart}</code><ApiCopy value={quickStart} label="Copiar cURL"/></div>
   <div className="rf-api-terminal-links">
    <Link href="/api/v0.5/docs/openapi"><Braces size={16}/> Contratos OpenAPI</Link>
    <Link href="/api/v0.5/docs/examples"><BookOpen size={16}/> Exemplos oficiais</Link>
   </div>
  </section>
  <section className="rf-api-operation-map" aria-label="Mapa de operações">
   <header className="rf-api-map-title"><span><ListFilter size={15}/> ÍNDICE TÉCNICO</span><h2>Encontre a operação.</h2>
    <p>Métodos, rotas e versões da mesma API, num só lugar.</p></header>
   <div className="rf-api-filters">
    <label><Search size={16}/><span className="sr-only">Buscar operações</span><input type="search" placeholder="Buscar rota, método ou assunto" value={query} onChange={e=>{setQuery(e.target.value);setLimit(PAGE_SIZE);}} /></label>
    <label><span>Versão</span><select value={version} onChange={e=>{setVersion(e.target.value);setLimit(PAGE_SIZE);playCatalogFeedback("travel");}}>
     <option value="all">Todas</option>{versions.map(v=><option key={v}>{v}</option>)}</select></label>
   </div>
   <p className="rf-api-result" role="status">{filtered.length} {filtered.length===1?"operação":"operações"}</p>
   <ul className="rf-api-directory-list" key={version}>{filtered.slice(0,limit).map(row=><li key={row.slug}>
    <a href={"/catalogo/api/"+encodeURIComponent(row.slug)} onClick={()=>playCatalogFeedback("travel")}>
     <b data-method={row.method}>{row.method}</b><div><strong>{row.title}</strong><code>{row.endpoint}</code></div><ArrowRight size={17} aria-hidden="true" />
    </a></li>)}</ul>
   {filtered.length===0&&<p className="rf-api-part-description">Nenhuma operação com esses filtros.</p>}
   {limit<filtered.length&&<button type="button" className="rf-api-copy rf-api-more" onClick={()=>{setLimit(n=>n+PAGE_SIZE);playCatalogFeedback("lock");}}>Mostrar mais operações <ArrowRight size={15}/></button>}
  </section>
 </div>;
}
