"use client";
import {catalogTabHref} from "@/lib/catalog-tabs";
import React from "react";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ResourceCarousel} from "./resource-carousel";
import type {ShelfPreview} from "@/lib/catalog-shelf-pagination";

type Plugin={id:string;title:string;description:string;category:string;status:string;availability?:ShelfPreview["availability"];author?:{display_name:string;username:string;avatar_url?:string}|null;metrics?:ShelfPreview["metrics"]};
export function PluginShelf(){
 const [items,setItems]=useState<ShelfPreview[]>([]),[state,setState]=useState<"loading"|"ready"|"error">("loading");
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  fetch("/api/v3/community/submissions?kind=plugin&sort=recent&limit=100",{cache:"no-store",signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();return await r.json() as {results?:Plugin[]};})
   .then(data=>{
    setItems((data.results??[]).filter(x=>x.status==="approved").map(x=>({
     href:"/catalogo/plugin/"+encodeURIComponent(x.id),title:x.title,description:x.description,category:x.category,
     origin:"community",author:x.author?.display_name,avatarUrl:x.author?.avatar_url,authorUrl:x.author?"/perfil/"+encodeURIComponent(x.author.username):undefined,
     availability:x.availability??"available",submissionId:x.id,metrics:x.metrics
    })));setState("ready");
   }).catch(()=>{if(!controller.signal.aborted)setState("error");});
  return()=>controller.abort();
 },[attempt]);
 if(state==="loading")return <section className="resource-carousel"><h2>Plugins</h2><p role="status">Consultando publicações…</p></section>;
 if(items.length)return <ResourceCarousel title="Plugins" description="Integrações Roblox e publicações da comunidade." viewAllHref={catalogTabHref("plugins")} items={items}/>;
 return <section className="resource-carousel"><div className="resource-carousel-heading"><div><span className="collection-kicker">COLEÇÃO ROFORGE</span><h2>Plugins</h2><p>{state==="error"?"Não foi possível consultar os plugins.":"Integrações Roblox e publicações da comunidade."}</p></div><Link href={catalogTabHref("plugins")}>Explorar plugins</Link></div>
  {state==="error"&&<button type="button" onClick={()=>{setState("loading");setAttempt(n=>n+1);}}>Tentar novamente</button>}
 </section>;
}
