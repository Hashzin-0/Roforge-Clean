"use client";
import {isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {FloatingField} from "@/components/ui/floating-field";
import {CatalogCardFrame} from "./catalog-card-frame";
import {ResourceSeals,ResourceSignals} from "./resource-seals";

import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {FilterCarousel} from "@/components/catalog/filter-carousel";
import {CommunityExplorer} from "@/components/community/community-ui";
import Link from "next/link";
import {ArrowUpRight,Search,PackageSearch} from "lucide-react";
import type {AssetItem,AssetCategory} from "@/lib/resource-catalog";
import {assetCategories} from "@/lib/asset-categories";
import {availabilityLabel} from "@/lib/resource-lifecycle";

type Props={items:AssetItem[];total:number;selected?:AssetCategory};
const PAGE_SIZE=30;
export function AssetExplorer({items,total,selected}:Props){
 const router=useRouter();
 const [query,setQuery]=useState(""),[origin,setOrigin]=useState("all"),[page,setPage]=useState(1);
 const [results,setResults]=useState(items),[count,setCount]=useState(total);
 const [status,setStatus]=useState<"idle"|"loading"|"error">("idle");
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  if(origin==="community")return;
  if(!query.trim()&&origin==="all"&&page===1){setResults(items);setCount(total);setStatus("idle");return;}
  const controller=new AbortController();
  const timer=setTimeout(async()=>{
   setStatus("loading");
   const params=new URLSearchParams({page:String(page),limit:String(PAGE_SIZE)});
   if(query.trim())params.set("q",query.trim().slice(0,80));
   if(selected)params.set("category",selected);
   if(origin!=="all")params.set("origin",origin);
   try{
    const response=await fetch("/api/v3.5/assets?"+params,{signal:controller.signal});
    if(!response.ok)throw new Error("Falha na consulta");
    const data=await response.json() as {data:AssetItem[];meta:{total:number}};
    if(!controller.signal.aborted){setResults(data.data);setCount(data.meta.total);setStatus("idle");}
   }catch{if(!controller.signal.aborted)setStatus("error");}
  },250);
  return ()=>{clearTimeout(timer);controller.abort();};
 },[query,origin,page,selected,items,total,retry]);
 const changeOrigin=(value:string)=>{setOrigin(value);setPage(1);};
 return <section className="asset-browser">
 <div className="catalog-controls"><FloatingField label="Pesquisar assets" shellClassName="catalog-search" leading={<Search size={17}/>} value={query} maxLength={80} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Pesquisar assets, formato, autor ou tag..." aria-label="Pesquisar assets"/></div>
 <div className="catalog-filter-bento">
 <FilterCarousel title="Tipo de asset" value={selected??"all"} onChange={v=>router.push(v==="all"?"/catalogo/assets":"/catalogo/assets/"+v)} options={[{id:"all",label:"Todos"},...assetCategories.map(x=>({id:x.slug,label:x.title}))]}/>
 <FilterCarousel title="Origem" value={origin} onChange={changeOrigin} options={[{id:"all",label:"Todas"},...(["own","external","partner"] as const).map(id=>({id,label:id==="own"?"Próprias":id==="partner"?"Parceiros":"Externas"})),{id:"community",label:"Comunidade"}]}/>
 </div>
 {origin==="community"?<CommunityExplorer initialKind={"asset"}/>:<>
 <div className="catalog-results-heading"><div><span className="eyebrow">RECURSOS DISPONÍVEIS</span><h2>{count} {count===1?"asset":"assets"}</h2></div><span aria-live="polite">{status==="loading"?"Buscando…":"Fontes e licenças informadas"}</span></div>
 {status==="error"&&<p role="alert">Não foi possível consultar o catálogo. <button onClick={()=>setRetry(x=>x+1)}>Tentar novamente</button></p>}
 {results.length?<div className="resource-grid" data-cinema-list="">{results.map(item=><CatalogCardFrame key={item.slug} href={"/catalogo/assets/"+item.categories[0]+"/"+item.slug} presentation={{author:item.author,authorUrl:item.authorUrl,tags:[...item.categories,...item.tags],previewUrl:item.previewKind==="image"?item.previewUrl??item.remotePreviewUrl:undefined}} seals={<ResourceSeals curated={isVerifiedCatalogResource({resourceKey:"catalog:asset:"+item.slug})} origin={item.origin} availability={item.availability}/>}><Link href={"/catalogo/assets/"+item.categories[0]+"/"+item.slug} data-cinema-motion="open" className="rf-resource-main">
 {item.remote?.provider==="open-library"&&<span className="availability-tag">GLB · CC0</span>}
 {item.remote?.provider==="skyrally"&&<span className="availability-tag">GLB disponível · CC BY</span>}
 {item.remote?.provider==="roblox-store"&&<span className="availability-tag">Referência Creator Store</span>}
 {item.availability!=="available"&&<span className="availability-tag">{availabilityLabel(item.availability)}</span>}
 <h2>{item.title}</h2><p>{item.description}</p><div className="detail-tags">{item.categories.map(category=><span key={category}>{category.toUpperCase()}</span>)}</div>
 <div className="resource-card-meta"><span>{item.author}</span><span>{item.format}</span></div><div className="resource-card-link">Ver asset <ArrowUpRight size={15}/></div>
 </Link><div className="rf-resource-bottom"><ResourceSignals href={"/catalogo/assets/"+item.categories[0]+"/"+item.slug} resourceKey={"catalog:asset:"+item.slug} available={item.availability==="available"}/></div></CatalogCardFrame>)}</div>:<div className="catalog-empty catalog-empty-page"><PackageSearch size={26}/><strong>Nenhum asset encontrado</strong><button onClick={()=>{changeOrigin("all");setQuery("");}}>Limpar filtros</button></div>}
 {count>PAGE_SIZE&&<nav className="resource-actions" aria-label="Páginas de assets"><button disabled={page===1||status==="loading"} onClick={()=>setPage(x=>x-1)}>Anterior</button><span>Página {page} de {Math.ceil(count/PAGE_SIZE)}</span><button disabled={page*PAGE_SIZE>=count||status==="loading"} onClick={()=>setPage(x=>x+1)}>Próxima</button></nav>}
 </>}</section>;
}
