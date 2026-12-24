"use client";
import {useState} from "react";
import Link from "next/link";
import {ArrowDown,ArrowUpRight,Box,Braces,BookOpen,Layers3,Archive,Bot,Cable,ScrollText,ShieldAlert} from "lucide-react";
import type {CatalogShelfKind,ShelfPreview} from "@/lib/catalog-shelf-pagination";
const icons={skills:BookOpen,agents:Bot,mcps:Cable,apis:Braces,directives:ScrollText,vaults:Archive,assets:Box,jailbreaks:ShieldAlert};
type Group={kind:CatalogShelfKind;title:string;description:string;total:number;preview?:ShelfPreview;href:string};
export function CatalogStudio({groups}:{groups:Group[]}){
 const [selected,setSelected]=useState(0);
 const group=groups[selected],Icon=icons[group.kind];
 return <section className="catalog-studio" aria-labelledby="catalog-studio-title">
  <div className="catalog-studio-light" aria-hidden="true"/>
  <div className="catalog-studio-copy"><span className="studio-eyebrow"><i/> ROFORGE / LIBRARY</span>
   <h1 id="catalog-studio-title">Biblioteca<br/><em>em cena.</em></h1>
   <p>Explore ferramentas e recursos para criar experiências Roblox. Selecione uma coleção para investigar.</p>
   <div className="catalog-studio-switch" aria-label="Selecionar coleção">{groups.map((g,i)=>{const Glyph=icons[g.kind];return <button key={g.kind} type="button" aria-pressed={i===selected} onClick={()=>setSelected(i)}><Glyph size={15}/>{g.title}</button>})}</div>
  </div>
  <div className="catalog-studio-visual">
   <div className="catalog-orbit orbit-a"/><div className="catalog-orbit orbit-b"/>
   <div className="catalog-projection" key={group.kind}>
    <div className="projection-top"><span><Layers3 size={15}/> {group.title}</span><small>COLEÇÃO</small></div>
    <div className="projection-icon"><Icon size={54} strokeWidth={1}/></div>
    <strong>{group.preview?.title??group.title}</strong>
    <span>{group.total.toLocaleString("pt-BR")} recursos</span>
    {group.preview&&<Link href={group.preview.href}>Ver recurso <ArrowUpRight size={15}/></Link>}
   </div>
  </div>
  <a className="catalog-studio-jump" href={"#colecao-"+group.kind}><ArrowDown size={15}/> Ir para {group.title}</a>
 </section>;
}
