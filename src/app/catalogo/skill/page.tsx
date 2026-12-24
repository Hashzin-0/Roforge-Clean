import {SiteHero} from "@/components/site-hero";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {CatalogExplorer} from "@/components/catalog/catalog-explorer";
import {getCatalogIndex} from "@/lib/catalog";
export const metadata={title:"Skills — Catálogo Roforge",description:"Explore Skills próprias, externas e de parceiros para desenvolvimento Roblox."};
export default async function SkillsPage(){const items=await getCatalogIndex("skill");return <main className="site-shell"><SiteHero eyebrow={<>BIBLIOTECA / SKILLS</>} title={<>Skills</>} description={<>Instruções especializadas, com autoria, origem e documentação identificadas.</>}/><CatalogNav active="skill"/><CatalogExplorer items={items} kind="skill"/><footer className="site-footer"><span>ROFORGE / SKILLS</span><span>{items.length} entradas</span></footer></main>;}