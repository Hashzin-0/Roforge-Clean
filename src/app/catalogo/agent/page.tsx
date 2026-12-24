import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {getCatalogEntry,getCatalogIndex} from "@/lib/catalog";
export const metadata={title:"Agentes — Catálogo Roforge"};
export default async function Page(){const index=await getCatalogIndex("agent");const items=await Promise.all(index.map(async item=>await getCatalogEntry("agent",item.slug)??item));return <main className="site-shell"><CatalogNav active="agent"/><Suspense fallback={<section className="adaptive-loading">Carregando recursos…</section>}><AdaptiveCatalog kind="agent" items={items}/></Suspense></main>;}
