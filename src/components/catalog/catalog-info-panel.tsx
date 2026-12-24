import React from "react";
import type {ReactNode} from "react";
import {UserRound,Handshake,Layers,FileText} from "lucide-react";

export function CatalogInfoPanel({entries,note}:{entries:Array<{label:string;value:ReactNode}>;note?:ReactNode}){
 const rows=entries.filter(e=>e.value!==null&&e.value!==undefined&&e.value!=="");
 if(!rows.length&&!note)return null;
 return <section className="catalog-info-panel" aria-label="Informações do recurso"><dl className="catalog-info-bento">{rows.map(row=>{
  const label=row.label.toLocaleLowerCase("pt-BR");
  const Icon=/autor|mantenedor|pesquisador/.test(label)?UserRound:/origem|parceiro/.test(label)?Handshake:/categoria|tipo|formato/.test(label)?Layers:FileText;
  return <div key={row.label} className="catalog-info-cell"><Icon size={23} aria-hidden="true"/><dt>{row.label}</dt><dd>{row.value}</dd></div>;
 })}{note&&<div className="catalog-info-note">{note}</div>}</dl></section>;
}
