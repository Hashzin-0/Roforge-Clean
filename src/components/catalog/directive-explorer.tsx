"use client";
import {isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {FloatingField} from "@/components/ui/floating-field";
import {CatalogCardFrame} from "./catalog-card-frame";
import {ResourceSeals,ResourceSignals} from "./resource-seals";

import {useMemo,useState} from "react";
import {FilterCarousel} from "@/components/catalog/filter-carousel";
import {CommunityExplorer} from "@/components/community/community-ui";
import Link from "next/link";
import {ArrowUpRight,FileText,Search} from "lucide-react";
import type {DirectiveItem,DirectiveOrigin,DirectiveScope} from "@/lib/directives";
const origins:{id:"all"|DirectiveOrigin;label:string}[]=[{id:"all",label:"Todas"},{id:"own",label:"Próprias"},{id:"external",label:"Externas"},{id:"partner",label:"Parceiros"}];
const scopes:{id:"all"|DirectiveScope;label:string}[]=[{id:"all",label:"Todas"},{id:"geral",label:"Geral"},{id:"projeto",label:"Projeto"}];
const limit={geral:4999,projeto:7999};
export function DirectiveExplorer({items}:{items:DirectiveItem[]}){
  const [query,setQuery]=useState(""),[origin,setOrigin]=useState<"all"|"community"|DirectiveOrigin>("all"),[scope,setScope]=useState<"all"|DirectiveScope>("all");
  const filtered=useMemo(()=>{const q=query.trim().toLocaleLowerCase("pt-BR");return items.filter(item=>(origin==="all"||item.origin===origin)&&(scope==="all"||item.scope===scope)&&(!q||[item.title,item.description,item.author,...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(q)));},[items,origin,scope,query]);
  return <section className="catalog-browser" aria-label="Explorar diretrizes">
    <div className="catalog-controls"><FloatingField label="Buscar diretrizes" shellClassName="catalog-search" leading={<Search size={17}/>} trailing={query&&<button type="button" aria-label="Limpar busca" onClick={()=>setQuery("")}>×</button>} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Buscar diretrizes por nome, autor ou assunto..." aria-label="Buscar diretrizes"/></div>
    <div className="catalog-filter-bento">
     <FilterCarousel title="Origem" value={origin} onChange={v=>setOrigin(v as typeof origin)} options={[...origins.map(x=>({id:x.id,label:x.label,count:x.id==="all"?items.length:items.filter(item=>item.origin===x.id).length})),{id:"community",label:"Comunidade"}]}/>
     {origin!=="community"&&<FilterCarousel title="Tipo de diretriz" value={scope} onChange={v=>setScope(v as typeof scope)} options={scopes.map(x=>({id:x.id,label:x.id==="all"?x.label:x.label+" · até "+limit[x.id],count:x.id==="all"?items.length:items.filter(item=>item.scope===x.id).length}))}/>}
    </div>
 {origin==="community"?<CommunityExplorer initialKind={"diretriz"}/>:<>
    <div className="catalog-results"><div className="catalog-results-heading"><div><span className="eyebrow">DIRETRIZES VERSIONADAS</span><h2>{filtered.length} {filtered.length===1?"diretriz":"diretrizes"}</h2></div><span>Geral: menos de 5.000 · Projeto: menos de 8.000 caracteres</span></div>
      {filtered.length?<div className="catalog-grid" data-cinema-list="">{filtered.map(item=><CatalogCardFrame key={item.slug} href={"/catalogo/diretriz/"+item.slug} presentation={{author:item.author,authorUrl:item.authorUrl,tags:item.tags}} seals={<ResourceSeals curated={isVerifiedCatalogResource({resourceKey:"catalog:diretriz:"+item.slug})} origin={item.origin}/>}><Link className="rf-resource-main" data-cinema-motion="open" href={"/catalogo/diretriz/"+item.slug}><div className="catalog-card-top"><span className="catalog-card-kind"><FileText size={14}/>{item.scope==="geral"?"Geral":"Projeto"}</span></div><h3>{item.title}</h3><p>{item.description}</p><div className="directive-card-count">{item.characters.toLocaleString("pt-BR")} / {limit[item.scope].toLocaleString("pt-BR")} caracteres</div></Link><div className="rf-resource-bottom"><div className="catalog-card-footer"><span>{item.author}</span><small>{item.license??"Licença não informada"}</small></div><ArrowUpRight size={16} className="catalog-card-arrow"/><ResourceSignals href={"/catalogo/diretriz/"+item.slug} resourceKey={"catalog:diretriz:"+item.slug}/></div></CatalogCardFrame>)}</div>:<div className="catalog-empty"><Search size={23}/><strong>Nenhuma diretriz encontrada</strong><p>Não existem diretrizes cadastradas com estes filtros. Altere a origem, o tipo ou a busca.</p><button type="button" onClick={()=>{setQuery("");setOrigin("all");setScope("all");}}>Limpar filtros</button></div>}
    </div>
  </>}</section>;
}
