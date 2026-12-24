import {SiteHero} from "@/components/site-hero";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {DirectiveExplorer} from "@/components/catalog/directive-explorer";
import {getDirectiveIndex} from "@/lib/directives";
export const metadata={title:"Diretrizes — Catálogo Roforge",description:"Diretrizes gerais e de projeto, com autoria, fonte e limites de caracteres."};
export default async function DirectivePage(){
  const items=await getDirectiveIndex();
  return <main className="site-shell"><SiteHero eyebrow={<>BIBLIOTECA / DIRETRIZES</>} title={<>Diretrizes</>} description={<>Instruções gerais e de projeto com autoria, origem, fonte verificável e limites definidos.</>}/><CatalogNav active="directive"/><DirectiveExplorer items={items}/><footer className="site-footer"><span>ROFORGE / DIRETRIZES</span><span>{items.length} entradas</span></footer></main>;
}
