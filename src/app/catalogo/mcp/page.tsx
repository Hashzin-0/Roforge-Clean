import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {getCatalogEntry,getCatalogIndex} from "@/lib/catalog";
export const metadata={title:"MCPs — Catálogo Roforge"};
export default async function Page(){const index=await getCatalogIndex("mcp");const items=await Promise.all(index.map(async item=>await getCatalogEntry("mcp",item.slug)??item));return <main className="site-shell"><CatalogNav active="mcp"/><Suspense fallback={<section className="adaptive-loading">Carregando recursos…</section>}><AdaptiveCatalog kind="mcp" items={items}/></Suspense></main>;}
