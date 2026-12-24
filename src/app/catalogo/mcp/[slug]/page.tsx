import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {getCatalogEntry,getCatalogIndex} from "@/lib/catalog";
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
type Props={params:Promise<{slug:string}>};
export const metadata={title:"MCP — Catálogo Roforge"};
export default async function Page({params}:Props){const {slug}=await params;const index=await getCatalogIndex("mcp");const items=await Promise.all(index.map(async item=>await getCatalogEntry("mcp",item.slug)??item));return <main className="site-shell"><CatalogNav active="mcp"/><Suspense fallback={<section className="adaptive-loading">Carregando detalhes…</section>}><AdaptiveCatalog kind="mcp" items={items} initialSlug={slug}/></Suspense></main>;}
