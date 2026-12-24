"use client";
import {useState} from "react";
import {Check,Copy,Terminal} from "lucide-react";
import type {CatalogInstallCommand} from "@/lib/catalog";

export function CatalogInstallCommands({commands}:{commands?:CatalogInstallCommand[]}){
 const [copied,setCopied]=useState<number|null>(null);
 if(!commands?.length)return null;
 async function copyCommand(command:string,index:number){
  try{await navigator.clipboard.writeText(command);setCopied(index);}catch{setCopied(null);}
 }
 return <section className="catalog-install-section" aria-label="Comandos de instalação">
  <span className="eyebrow"><Terminal size={14}/>INSTALAÇÃO</span>
  <h2>Comandos de instalação</h2>
  <p>Comandos publicados pelo projeto de origem. Confira o repositório e as dependências antes de executar; o Roforge apenas permite copiar, não instala nem executa nada.</p>
  <div className="catalog-install-grid">{commands.map((item,index)=><div className="catalog-install-card" key={item.label}>
   <div className="catalog-install-card-header"><div><strong>{item.label}</strong><small>{item.environment}</small></div>
    <button className="catalog-install-copy" type="button" onClick={()=>void copyCommand(item.command,index)} aria-label={"Copiar: "+item.label}>{copied===index?<Check size={14}/>:<Copy size={14}/>} {copied===index?"Copiado":"Copiar"}</button></div>
   <pre className="catalog-install-code"><code>{item.command}</code></pre>
   <a className="catalog-install-source" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Ver instruções originais</a>
  </div>)}</div>
 </section>;
}
