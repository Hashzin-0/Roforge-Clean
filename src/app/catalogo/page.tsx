import {readCatalogTab} from "@/lib/catalog-tabs";
import "../reference-catalog.css";
import "../catalog-showcase.css";
import {ReferenceCatalog} from "@/components/reference/reference-catalog";
import {catalogShelfKinds} from "@/lib/catalog-shelf-pagination";
import {catalogShelfInfo,getCatalogShelfPage,getInitialCatalogCarousels} from "@/lib/catalog-shelves";
import {getInitialCommunityThemeShelves} from "@/lib/reference-catalog-community-shelves";
import {getInitialReferenceHype} from "@/lib/reference-catalog-hype-server";
import {getCatalogPluginShelf} from "@/lib/catalog-plugin-shelf";
import {pluginSeedQuery,type PluginShelfSeed} from "@/lib/catalog-plugin-shelf-query";
export const metadata={title:"Catálogo — Roforge",description:"Explore Skills, agentes, MCPs, APIs, Vaults, Assets e plugins do Roforge."};
type Props={searchParams:Promise<{tab?:string|string[]}>};
async function seedPlugins(tab:ReturnType<typeof readCatalogTab>):Promise<PluginShelfSeed|undefined>{
 const query=pluginSeedQuery(tab);
 if(!query)return undefined;
 try{return {page:await getCatalogPluginShelf(query),preview:query.preview===true};}
 catch{return undefined;} // The official card still renders. Retry only in Todos/Plugins.
}
export default async function CatalogPage({searchParams}:Props){
 const initialTab=readCatalogTab((await searchParams).tab);
 const [groups,initialCarousels,initialHype,initialCommunity,initialPlugins]=await Promise.all([
  Promise.all(catalogShelfKinds.map(async kind=>({
   kind,...catalogShelfInfo[kind],page:await getCatalogShelfPage(kind,0)
  }))),
  getInitialCatalogCarousels(),
  getInitialReferenceHype(),
  getInitialCommunityThemeShelves(initialTab),
  seedPlugins(initialTab)
 ]);
 return <ReferenceCatalog groups={groups} initialTab={initialTab} initialCarousels={initialCarousels} initialHype={initialHype} initialCommunity={initialCommunity} initialPlugins={initialPlugins}/>;
}
