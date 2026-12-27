"use client";
import {isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {FloatingField} from "@/components/ui/floating-field";
import {CatalogCardFrame} from "./catalog-card-frame";
import {ResourceSeals,ResourceSignals} from "./resource-seals";

import {useMemo,useState} from "react";
import {FilterCarousel} from "@/components/catalog/filter-carousel";
import {CommunityExplorer} from "@/components/community/community-ui";
import {availabilityLabel} from "@/lib/resource-lifecycle";
import type {VaultItem} from "@/lib/resource-catalog";
import Link from "next/link";
import {Archive,ArrowUpRight,FolderOpen,Search} from "lucide-react";

const origins=[["own","Próprias"],["external","Externas"],["partner","Parceiros"]] as const;
export function VaultExplorer({items}:{items:VaultItem[]}){
 const [query,setQuery]=useState(""),[origin,setOrigin]=useState<"all"|"own"|"external"|"partner"|"community">("all");
 const filtered=useMemo(()=>items.filter(item=>(origin==="all"||origin==="community"||item.origin===origin)&&[item.title,item.description,item.author,...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR"))),[items,origin,query]);
 return <section className="catalog-browser" aria-label="Explorar Vaults">
  <div className="catalog-controls"><FloatingField label="Buscar Vaults" shellClassName="catalog-search" leading={<Search size={17}/>} trailing={query&&<button type="button" aria-label="Limpar busca" onClick={()=>setQuery("")}>×</button>} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar Vaults por nome, autor ou assunto..." aria-label="Buscar Vaults"/></div>
  <div className="catalog-filter-bento"><FilterCarousel title="Origem" value={origin} onChange={v=>setOrigin(v as typeof origin)} options={[{id:"all",label:"Todas",count:items.length},...origins.map(([id,label])=>({id,label,count:items.filter(item=>item.origin===id).length})),{id:"community",label:"Comunidade"}]}/></div>
  {origin==="community"?<CommunityExplorer initialKind="vault"/>:<>
   <div className="catalog-results-heading"><div><span className="eyebrow">BIBLIOTECA DE VAULTS</span><h2>{filtered.length} {filtered.length===1?"Vault":"Vaults"}</h2></div><span>Origem, licença e proveniência identificadas</span></div>
   {filtered.length?<div className="resource-grid" data-cinema-list="">{filtered.map(item=><CatalogCardFrame key={item.slug} href={"/catalogo/vault/"+item.slug} presentation={{author:item.author,authorUrl:item.authorUrl,tags:item.tags}} seals={<ResourceSeals curated={isVerifiedCatalogResource({resourceKey:"catalog:vault:"+item.slug})} origin={item.origin} availability={item.availability}/>}><Link href={"/catalogo/vault/"+item.slug} data-cinema-motion="open" className="rf-resource-main"><div className="resource-card-heading"><Archive size={19}/></div>{item.availability!=="available"&&<span className="availability-tag">{availabilityLabel(item.availability)}</span>}<h2>{item.title}</h2><p>{item.description}</p><div className="resource-card-meta"><span>{item.sections.length} áreas temáticas</span>{item.redistribution==="permitted"&&item.availability==="available"&&<span><FolderOpen size={13}/> Acervo autorizado</span>}</div><div className="resource-card-link">Ver catálogo <ArrowUpRight size={15}/></div></Link><div className="rf-resource-bottom"><ResourceSignals href={"/catalogo/vault/"+item.slug} resourceKey={"catalog:vault:"+item.slug} available={item.availability==="available"}/></div></CatalogCardFrame>)}</div>:<div className="catalog-empty catalog-empty-page"><Archive size={26}/><strong>Nenhum Vault encontrado</strong><p>Não há Vaults cadastrados para esta busca ou origem.</p><button type="button" onClick={()=>{setQuery("");setOrigin("all");}}>Limpar filtros</button></div>}
  </>}
 </section>;
}
