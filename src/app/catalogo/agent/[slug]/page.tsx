import {PublishedCatalogEntry} from "@/components/catalog/published-catalog-entry";
import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
import {getCatalogEntry} from "@/lib/catalog";
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
type Props={params:Promise<{slug:string}>};
export const metadata={title:"Agente — Catálogo Roforge"};
export default async function Page({params}:Props){
 const {slug}=await params;
 const item=await getCatalogEntry("agent",slug);
 if(item)return <PublishedCatalogEntry item={item} kind="agent"/>;
 return <main className="site-shell"><CatalogNav active="agent"/><Suspense fallback={<section className="adaptive-loading">Carregando detalhes…</section>}><AdaptiveCatalog kind="agent" items={[]} initialSlug={slug}/></Suspense></main>;
}
