import {SiteHero} from "@/components/site-hero";
import {notFound} from "next/navigation";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AssetExplorer} from "@/components/catalog/asset-explorer";
import {getAssetIndex,assetCategories,type AssetCategory} from "@/lib/resource-catalog";
type Props={params:Promise<{category:string}>};
export const dynamic="force-static";
export const dynamicParams=true;
export const revalidate=false;
export async function generateMetadata({params}:Props){const {category}=await params;const item=assetCategories.find(item=>item.slug===category);return {title:item?item.title+" — Assets Roforge":"Categoria desconhecida"};}
export default async function AssetCategoryPage({params}:Props){const {category}=await params;const entry=assetCategories.find(item=>item.slug===category);if(!entry)notFound();const items=await getAssetIndex(category as AssetCategory);return <main className="site-shell"><SiteHero eyebrow={<>BIBLIOTECA / ASSETS / {entry.slug.toUpperCase()}</>} title={<>{entry.title}</>} description={<>{entry.description}</>}></SiteHero><CatalogNav active="assets"/><AssetExplorer key={category} items={items.slice(0,30)} total={items.length} selected={entry.slug}/><footer className="site-footer"><span>ROFORGE / ASSETS</span><span>{items.length} recursos</span></footer></main>;}

