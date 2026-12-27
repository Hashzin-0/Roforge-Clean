import {catalogTabHref} from "@/lib/catalog-tabs";
import {getStudioPluginCards} from "@/lib/studio-plugin-catalog";
import Link from "next/link";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {AvailabilityNotice} from "@/components/catalog/wishlist-ui";
import {officialStudioPlugin as studio} from "@/lib/official-studio-plugin";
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
 if(slug===studio.slug)return <PublishedResourceDetail area="plugin" back={{href:catalogTabHref("plugins"),label:"Voltar aos plugins",category:studio.category}}
  eyebrow="Plugin" title={studio.title} description={studio.description} resourceKey={studio.resourceKey} origin={studio.origin} info={[{label:"Autor",value:studio.author}]}
  availability={<AvailabilityNotice availability={studio.availability} resourceKey={studio.resourceKey}/>}>
  <section className="detail-content"><h2>Plugin em desenvolvimento</h2><p>O código-fonte está disponível. O plugin não está publicado na Creator Store.</p><Link href={studio.sourceUrl} target="_blank" rel="noreferrer">Ver código-fonte</Link></section>
 </PublishedResourceDetail>;
 const item=getStudioPluginCards().find(card=>card.slug===slug);
 if(item)return <PublishedCatalogEntry item={item} kind="plugin"/>;
 return <main className="site-shell"><CatalogNav active="plugin"/><Suspense fallback={<section className="adaptive-loading">Carregando detalhes…</section>}><AdaptiveCatalog kind="plugin" items={[]} initialSlug={slug}/></Suspense></main>;
}
