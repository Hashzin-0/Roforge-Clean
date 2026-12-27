"use client";
import {officialCatalogLabel,isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {ElasticFeedbackText} from "@/components/ui/elastic-label";
import Link from "next/link";
import React,{useEffect,useState} from "react";
import {ArrowUpRight,Star,Share2,Activity} from "lucide-react";
import {CatalogCardFrame} from "./catalog-card-frame";
import {ResourceSeals,ResourceSignals} from "./resource-seals";
import type {ShelfPreview} from "@/lib/catalog-shelf-pagination";


const statusLabel={available:"Disponível",development:"Em desenvolvimento",soon:"Em breve"};
function favoriteKey(href:string){
 const url=new URL(href,"https://roforge.invalid");
 const slug=url.searchParams.get("item")??decodeURIComponent(url.pathname.split("/").pop()??"");
 if(url.pathname.startsWith("/catalogo/skill/"))return "roforge:skill-favorite:"+slug;
 return "roforge:catalog-favorite:"+url.pathname+":"+slug;
}
export function CinematicResourceCard({item,index,title}:{item:ShelfPreview;index:number;title:string}){
 const [favorite,setFavorite]=useState(false),[message,setMessage]=useState("");
 const key=favoriteKey(item.href);
 useEffect(()=>{try{setFavorite(localStorage.getItem(key)==="1");}catch{/* Storage unavailable. */}},[key]);
 function toggle(){
  try{const next=!favorite;localStorage.setItem(key,next?"1":"0");setFavorite(next);setMessage(next?"Favorito salvo neste dispositivo.":"Favorito removido.");}
  catch{setMessage("Não foi possível salvar o favorito.");}
 }
 async function share(){
  try{
   const url=new URL(item.href,window.location.origin).href;
   if(navigator.share)await navigator.share({title:item.title,url});
   else if(navigator.clipboard)await navigator.clipboard.writeText(url);
   else throw Error();
   setMessage("Link compartilhado ou copiado.");
  }catch(e){if(!(e instanceof Error&&e.name==="AbortError"))setMessage("Não foi possível compartilhar.");}
 }
 return <CatalogCardFrame href={item.href} presentation={{author:item.author,authorUrl:item.authorUrl,avatarUrl:item.avatarUrl,tags:item.tags??(item.category?[item.category]:[]),previewUrl:item.previewUrl}} seals={<ResourceSeals officialLabel={officialCatalogLabel(item)} curated={isVerifiedCatalogResource(item)} origin={item.origin} availability={item.availability}/>}>
  <div className={"cinema-resource tone-"+index%5}>
  <div className="cinema-resource-content">
   <div className="resource-badges"><span>{item.category??title}</span>{item.availability&&<span className={"resource-status "+item.availability}><Activity size={12}/>{statusLabel[item.availability]}</span>}</div>
   <h3><Link href={item.href} data-cinema-motion="open">{item.title} <ArrowUpRight size={17}/></Link></h3>
   {item.description&&<p>{item.description}</p>}
   {item.resourceKey&&<ResourceSignals href={item.href} resourceKey={item.resourceKey} metrics={item.metrics} submissionId={item.submissionId} available={(item.availability??"available")==="available"}/>}
   <div className="resource-actions"><Link href={item.href} data-cinema-motion="open">Explorar <ArrowUpRight size={15}/></Link>
    <button type="button" onClick={toggle} aria-label={favorite?"Remover favorito":"Favoritar "+item.title} aria-pressed={favorite}><Star size={16} fill={favorite?"currentColor":"none"}/></button>
    <button type="button" onClick={()=>void share()} aria-label={"Compartilhar "+item.title}><Share2 size={15}/></button>
   </div>
   <span className={message?"rf-cinema-action-feedback":undefined} role="status">{message&&<ElasticFeedbackText>{message}</ElasticFeedbackText>}</span>
  </div>
 </div>
 </CatalogCardFrame>;
}
