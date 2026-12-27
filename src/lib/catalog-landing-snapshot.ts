import type {GroupedShelfKind} from "./catalog-carousel-groups";
import type {ShelfPage,ShelfPreview} from "./catalog-shelf-pagination";

export const CATALOG_LANDING_SNAPSHOT_VERSION=1;
// This internal artifact includes the link the item would have if available.
// The request-facing projection only includes it when release state allows it.
export type BuiltLandingPreview=Omit<ShelfPreview,"downloadUrl">&{availableDownloadUrl?:string};
export type BuiltLandingPage=Omit<ShelfPage,"items">&{items:BuiltLandingPreview[]};
export type CatalogLandingSnapshot={
 version:number;
 flat:Record<GroupedShelfKind,BuiltLandingPage>;
 groups:Record<GroupedShelfKind,Array<{id:string;title:string;page:BuiltLandingPage}>>;
};

export function releaseBuiltLandingPage(
 page:BuiltLandingPage,overrides:ReadonlyMap<string,NonNullable<ShelfPreview["availability"]>>,
):ShelfPage{
 return {...page,items:page.items.map(({availableDownloadUrl,...item})=>{
  const availability=(item.resourceKey&&overrides.get(item.resourceKey))||item.availability||"available";
  return {...item,availability,downloadUrl:availability==="available"?availableDownloadUrl:undefined};
 })};
}
