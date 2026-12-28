import type {CatalogItem} from "./catalog";
import type {AssetItem} from "./resource-catalog";
import type {ShelfPreview} from "./catalog-shelf-pagination";

export function shelfAssetPreview(x:AssetItem):ShelfPreview {
 return {href:"/catalogo/assets/"+encodeURIComponent(x.categories[0])+"/"+encodeURIComponent(x.slug),
  title:x.title,description:x.description,category:x.format,origin:x.origin,author:x.author,authorUrl:x.authorUrl,
  tags:x.tags,displayTags:x.categories,previewUrl:x.previewKind==="image"?x.previewUrl??x.remotePreviewUrl:undefined,
  sourceUrl:x.sourceUrl,resourceKey:"catalog:asset:"+x.slug,availability:x.availability??"available",
  downloadUrl:(!x.availability||x.availability==="available")&&(x.downloadUrl||x.downloadParts?.length||x.remote&&["sketchfab","kim","skyrally","open-library","member","ambientcg"].includes(x.remote.provider))?"/api/v3.5/assets/"+encodeURIComponent(x.slug)+"/download":undefined};
}

export function catalogItemPreview(x:CatalogItem):ShelfPreview{
  const detailPath="/catalogo/"+x.kind;
  return {
    href:detailPath+"/"+encodeURIComponent(x.slug),
    title:x.title,description:x.description,category:x.category,origin:x.origin,
    author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:x.availability??"available" as const,
    sourceUrl:x.sourceUrl,resourceKey:"catalog:"+x.kind+":"+x.slug,
    downloadUrl:(!x.availability||x.availability==="available")?x.downloadUrl:undefined
  };
}
