"use client";
import React,{useEffect,useRef,useState} from "react";
import Link from "next/link";
import {ArrowUpRight,ChevronLeft,ChevronRight} from "lucide-react";
import {CinematicResourceCard} from "./cinematic-resource-card";
import type {ShelfPreview} from "@/lib/catalog-shelf-pagination";
export type ResourcePreview=ShelfPreview;
export function ResourceCarousel({title,description,viewAllHref,items,onLoadMore,loading=false,loadError=false}:{title:string;description?:string;viewAllHref?:string;items:ResourcePreview[];onLoadMore?:()=>Promise<void>;loading?:boolean;loadError?:boolean}){
 const [origin,setOrigin]=useState("all");
 const track=useRef<HTMLDivElement>(null);
 const [edges,setEdges]=useState({start:true,end:false});
 useEffect(()=>{
  const el=track.current;if(!el)return;
  const update=()=>setEdges({start:el.scrollLeft<2,end:el.scrollLeft+el.clientWidth>=el.scrollWidth-2});
  update();el.addEventListener("scroll",update,{passive:true});
  const observer=new ResizeObserver(update);observer.observe(el);
  return()=>{el.removeEventListener("scroll",update);observer.disconnect();};
 },[items.length]);
 async function scroll(direction:number){
  const el=track.current;if(!el)return;
  if(direction>0&&edges.end&&onLoadMore&&!loading)await onLoadMore();
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off";
  el.scrollBy({left:direction*Math.max(260,el.clientWidth*.72),behavior:reduced?"instant":"smooth"});
 }
 if(!items.length)return null;
 return <section className="resource-carousel cinematic-carousel" aria-label={title}>
  <div className="resource-carousel-heading"><div><span className="collection-kicker">COLEÇÃO ROFORGE</span><h2>{title}</h2>{description&&<p>{description}</p>}</div>
   <div className="resource-carousel-controls">{viewAllHref&&<Link href={viewAllHref}>Ver todos <ArrowUpRight size={15}/></Link>}
    <button type="button" disabled={edges.start} aria-label={"Voltar itens de "+title} onClick={()=>void scroll(-1)}><ChevronLeft size={18}/></button>
    <button type="button" disabled={edges.end&&!onLoadMore||loading} aria-label={"Avançar itens de "+title} onClick={()=>void scroll(1)}><ChevronRight size={18}/></button>
   </div>
  </div>
  <div className="resource-filter"><label>Origem <select value={origin} onChange={e=>setOrigin(e.target.value)}><option value="all">Todas</option><option value="own">Próprias</option><option value="partner">Parceiros</option><option value="external">Externas</option></select></label><small>Itens carregados · {items.length}</small></div>
  <div data-cinema-list="" className="cinematic-track resource-carousel-track" ref={track} tabIndex={0} role="group" aria-label={"Itens de "+title}>
   {items.filter(item=>origin==="all"||item.origin===origin).map((item,i)=><CinematicResourceCard key={item.href} item={item} index={i} title={title}/>)}
   {onLoadMore&&<button type="button" className="cinematic-more" disabled={loading} onClick={()=>void onLoadMore()}>{loading?"Carregando…":loadError?"Tentar novamente":"Carregar mais"}</button>}
  </div>
  {loadError&&<p role="alert">Não foi possível carregar mais itens. Tente novamente.</p>}
 </section>;
}
