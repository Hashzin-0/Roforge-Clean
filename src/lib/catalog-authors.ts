import {cache} from "react";
import {getCatalogIndex} from "@/lib/catalog";
import {getDirectiveIndex} from "@/lib/directives";
import {getAssetIndex,getVaultIndex} from "@/lib/resource-catalog";

export const authorResources=cache(async()=>{
 const [catalog,assets,vaults,directives]=await Promise.all([getCatalogIndex(),getAssetIndex(),getVaultIndex(),getDirectiveIndex()]);
 return [
  ...catalog.map(x=>({author:x.author,title:x.title,url:"/catalogo/"+x.kind+"/"+x.slug})),
  ...assets.map(x=>({author:x.author,title:x.title,url:"/catalogo/assets/"+x.categories[0]+"/"+x.slug})),
  ...vaults.map(x=>({author:x.author,title:x.title,url:"/catalogo/vault/"+x.slug})),
  ...directives.map(x=>({author:x.author,title:x.title,url:"/catalogo/diretriz/"+x.slug}))
 ];
});
