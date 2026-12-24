import Link from "next/link";
import {BookOpen,Braces,Bot,Cable,ScrollText,Archive,Boxes,ShieldAlert,Layers,Images,Plug,ChevronDown,LayoutGrid} from "lucide-react";
import type {CatalogKind} from "@/lib/catalog";
const links:{kind:CatalogKind|"directive"|"vault"|"assets"|"jailbreak"|"colecoes"|"showcase"|"plugin";href:string;label:string;icon:typeof BookOpen}[]=[
 {kind:"skill",href:"/catalogo/skill",label:"Skills",icon:BookOpen},{kind:"agent",href:"/catalogo/agent",label:"Agents",icon:Bot},{kind:"mcp",href:"/catalogo/mcp",label:"MCPs",icon:Cable},{kind:"api",href:"/catalogo/api",label:"APIs",icon:Braces},{kind:"plugin",href:"/catalogo/plugin",label:"Plugins",icon:Plug},{kind:"directive",href:"/catalogo/diretriz",label:"Diretrizes",icon:ScrollText},{kind:"jailbreak",href:"/catalogo/jailbreak",label:"Jailbreaks",icon:ShieldAlert},{kind:"vault",href:"/catalogo/vault",label:"Vaults",icon:Archive},{kind:"assets",href:"/catalogo/assets",label:"Assets",icon:Boxes},{kind:"colecoes",href:"/catalogo/colecoes",label:"Coleções",icon:Layers},{kind:"showcase",href:"/catalogo/showcase",label:"Showcase",icon:Images}
];
/** The catalog category switcher is one control, not another horizontal tab bar. */
export function CatalogNav({active}:{active?:CatalogKind|"directive"|"vault"|"assets"|"jailbreak"|"colecoes"|"showcase"|"plugin"}){
 const current=links.find(item=>item.kind===active);
 return <nav className="catalog-nav" aria-label="Áreas do catálogo"><Link className="catalog-nav-root" href="/catalogo"><LayoutGrid size={16}/>Todo o catálogo</Link><details className="catalog-nav-menu"><summary><span>{current?.label??"Explorar áreas"}</span><ChevronDown size={16}/></summary><div className="catalog-nav-options">{links.map(({kind,href,label,icon:Icon})=><Link href={href} key={kind} aria-current={kind===active?"page":undefined} className={kind===active?"active":""}><Icon size={17}/>{label}</Link>)}</div></details></nav>;
}
