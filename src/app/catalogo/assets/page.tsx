import {SiteHero} from "@/components/site-hero";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {AssetExplorer} from "@/components/catalog/asset-explorer";
import {getAssetIndex} from "@/lib/resource-catalog";
export const metadata={title:"Assets — Catálogo Roforge",description:"Catálogo de assets para Roblox: 3D, 2D, R6, R15, VFX, UI, UX, SFX e outras categorias."};
export default async function AssetsPage(){const items=await getAssetIndex();return <main className="site-shell"><SiteHero eyebrow={<>BIBLIOTECA / ASSETS</>} title={<>Assets</>} description={<>Um catálogo dentro do catálogo, com filtros por formato, categoria, origem e compatibilidade.</>}/><CatalogNav active="assets"/><AssetExplorer key={"all"} items={items.slice(0,30)} total={items.length}/><footer className="site-footer"><span>ROFORGE / ASSETS</span><span>{items.length} recursos</span></footer></main>;}

