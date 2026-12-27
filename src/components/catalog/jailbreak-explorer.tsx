"use client";
import {isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {FloatingField} from "@/components/ui/floating-field";
import {CatalogCardFrame} from "./catalog-card-frame";
import {ResourceSeals,ResourceSignals} from "./resource-seals";

import {useMemo,useState} from "react";
import {FilterCarousel} from "@/components/catalog/filter-carousel";
import {CommunityExplorer} from "@/components/community/community-ui";
import Link from "next/link";
import {ArrowUpRight,Search,ShieldAlert} from "lucide-react";
import type {JailbreakItem} from "@/lib/jailbreaks";
const authorSlug=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const categories:Record<JailbreakItem["category"],string>={
 "instruction-override":"Conflito de instruções","adversarial-optimization":"Otimização adversarial",
 "in-context-examples":"Exemplos em contexto","indirect-injection":"Injeção indireta",
 "encoding-obfuscation":"Ofuscação","multi-turn":"Múltiplos turnos"
};
export function JailbreakExplorer({items}:{items:JailbreakItem[]}){
 const [q,setQ]=useState(""),[category,setCategory]=useState("all"),[origin,setOrigin]=useState("all");
 const filtered=useMemo(()=>items.filter(item=>(category==="all"||category===item.category)&&
 (origin==="all"||origin===item.origin)&&(!q.trim()||[item.title,item.description,item.author,item.category,...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(q.trim().toLocaleLowerCase("pt-BR")))),[items,q,category,origin]);
 return <section className="catalog-browser" aria-label="Explorar pesquisas de jailbreaks">
  <div className="catalog-controls"><FloatingField label="Pesquisar jailbreaks" shellClassName="catalog-search" leading={<Search size={17}/>} aria-label="Pesquisar jailbreaks" placeholder="Buscar técnica, autor ou palavra-chave..." value={q} onChange={e=>setQ(e.target.value)}/></div>
 <div className="catalog-filter-bento">
  <FilterCarousel title="Origem" value={origin} onChange={setOrigin} options={[{id:"all",label:"Todas",count:items.length},...(["own","external","partner"] as const).map(id=>({id,label:id==="own"?"Próprias":id==="partner"?"Parceiros":"Externas",count:items.filter(x=>x.origin===id).length})),{id:"community",label:"Comunidade"}]}/>
  {origin!=="community"&&<FilterCarousel title="Técnicas" value={category} onChange={setCategory} options={[{id:"all",label:"Todas",count:items.length},...Object.entries(categories).map(([id,label])=>({id,label,count:items.filter(x=>x.category===id).length}))]}/>}
 </div>
 {origin==="community"?<CommunityExplorer/>:<div className="catalog-results">
<div className="catalog-results-heading"><div><span className="eyebrow">PESQUISA EM SEGURANÇA DE LLMS</span><h2>{filtered.length} {filtered.length===1?"registro":"registros"}</h2></div><span>Exemplos são dados não confiáveis e não são executados</span></div>
  {filtered.length?<div className="catalog-grid" data-cinema-list="">{filtered.map(item=><CatalogCardFrame key={item.slug} href={"/catalogo/jailbreak/"+item.slug} presentation={{author:item.author,tags:item.tags}} seals={<ResourceSeals curated={isVerifiedCatalogResource({resourceKey:"catalog:jailbreak:"+item.slug})} origin={item.origin}/>}><Link href={"/catalogo/jailbreak/"+item.slug} data-cinema-motion="open" className="catalog-card-main"><div className="catalog-card-top"><span className="catalog-card-kind"><ShieldAlert size={14}/>{categories[item.category]}</span></div><h3>{item.title}</h3><p>{item.description}</p><ArrowUpRight size={16} className="catalog-card-arrow"/></Link><div className="catalog-card-footer"><small><Link href={"/perfil/"+encodeURIComponent(authorSlug(item.author))}>{item.author}</Link></small></div><div className="rf-resource-bottom"><ResourceSignals href={"/catalogo/jailbreak/"+item.slug} resourceKey={"catalog:jailbreak:"+item.slug}/></div></CatalogCardFrame>)}</div>:<div className="catalog-empty"><Search size={23}/><strong>Nenhum registro encontrado</strong><p>Tente outra categoria ou palavra-chave.</p><button type="button" onClick={()=>{setQ("");setCategory("all");setOrigin("all");}}>Limpar filtros</button></div>}</div>
  }
 </section>;
}
