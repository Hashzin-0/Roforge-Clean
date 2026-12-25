import {getStudioPluginCards} from "@/lib/studio-plugin-catalog";
import {PublishedCatalogEntry} from "@/components/catalog/published-catalog-entry";
import {Suspense} from "react";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AdaptiveCatalog} from "@/components/catalog/adaptive-catalog";
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
type Props={params:Promise<{slug:string}>};
export const metadata={title:"Plugin — Catálogo Roforge"};
export default async function Page({params}:Props){
 const {slug}=await params;
 const item=getStudioPluginCards().find(card=>card.slug===slug);
 if(item)return <PublishedCatalogEntry item={item} kind="plugin"/>;
 return <main className="site-shell"><CatalogNav active="plugin"/><Suspense fallback={<section className="adaptive-loading">Carregando detalhes…</section>}><AdaptiveCatalog kind="plugin" items={[]} initialSlug={slug}/></Suspense></main>;
}
