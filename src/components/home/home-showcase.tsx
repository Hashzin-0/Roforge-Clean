"use client";
import {useState} from "react";
import Link from "next/link";
import {ArrowUpRight,Box,Code2,Gamepad2,Layers3} from "lucide-react";

const modules=[
 {title:"Interfaces",tag:"EDITOR VISUAL",href:"/engines?tab=interfaces",Icon:Layers3,description:"Monte interfaces com camadas, propriedades e exportação para Roblox."},
 {title:"Editor de jogos",tag:"EM DESENVOLVIMENTO",href:"/engines?tab=editor",Icon:Gamepad2,description:"Conheça os modos planejados para ferramentas de criação de jogos."},
 {title:"Geração 3D",tag:"EM BREVE",href:"/engines?tab=geracao",Icon:Box,description:"Explore a proposta de geração de modelos e ambientes 3D."}
] as const;

export function HomeShowcase(){
 const [active,setActive]=useState(0);
 const item=modules[active];
 return <section className="showcase-stage" id="plataforma" aria-labelledby="showcase-heading">
  <div className="showcase-copy">
   <span className="studio-eyebrow"><i/> MODULOS / ENGINE</span>
   <h2 id="showcase-heading">Uma oficina.<br/><em>Múltiplas dimensões.</em></h2>
   <div className="showcase-selector" aria-label="Selecionar módulo">
    {modules.map(({title,Icon},i)=><button type="button" key={title} aria-pressed={active===i} onClick={()=>setActive(i)}><span>0{i+1}</span><Icon size={19}/>{title}</button>)}
   </div>
   <div className="showcase-description" aria-live="polite"><small>{item.tag}</small><p>{item.description}</p><Link href={item.href}>Conhecer módulo <ArrowUpRight size={16}/></Link></div>
  </div>
  <div className="showcase-visual" data-module={active} aria-hidden="true">
   <div className="showcase-ring"/><div className="showcase-ring second"/>
   <div className="showcase-stack"><div/><div/><div><item.Icon size={54} strokeWidth={1}/></div></div>
   <span className="showcase-coordinate"><Code2 size={15}/> RF / {String(active+1).padStart(2,"0")}</span>
  </div>
 </section>;
}
