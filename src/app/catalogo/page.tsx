import {readCatalogTab} from "@/lib/catalog-tabs";
import "../reference-catalog.css";
import "../catalog-showcase.css";
import {ReferenceCatalog} from "@/components/reference/reference-catalog";
import {catalogShelfKinds} from "@/lib/catalog-shelf-pagination";
import {catalogShelfInfo,getCatalogShelfPage,getInitialCatalogCarousels} from "@/lib/catalog-shelves";
import {getInitialCommunityThemeShelves} from "@/lib/reference-catalog-community-shelves";
import {getInitialReferenceHype} from "@/lib/reference-catalog-hype-server";
export const metadata={title:"Catálogo — Roforge",description:"Explore Skills, agentes, MCPs, APIs, Vaults, Assets e plugins do Roforge."};
type Props={searchParams:Promise<{tab?:string|string[]}>};
export default async function CatalogPage({searchParams}:Props){
 const initialTab=readCatalogTab((await searchParams).tab);
 const [groups,initialCarousels,initialHype,initialCommunity]=await Promise.all([
  Promise.all(catalogShelfKinds.map(async kind=>({
   kind,...catalogShelfInfo[kind],page:await getCatalogShelfPage(kind,0)
  }))),
  getInitialCatalogCarousels(),
  getInitialReferenceHype(),
  getInitialCommunityThemeShelves()
 ]);
 return <ReferenceCatalog groups={groups} initialTab={initialTab} initialCarousels={initialCarousels} initialHype={initialHype} initialCommunity={initialCommunity}/>;
}
