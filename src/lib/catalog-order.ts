import type {ShelfPreview} from "./catalog-shelf-pagination";

export const catalogSortOptions=[
 ["top","Destaques"],["az","A → Z"],["za","Z → A"],
 ["downloads","Mais baixados"],["usage","Mais usados"],["likes","Mais gostei"],
 ["reviews","Mais bem avaliados"],["hype","Mais hypados"],["copied","Mais copiados"],
] as const;
export type CatalogSort=typeof catalogSortOptions[number][0];
export type CatalogCounters={downloads?:number;usage?:number};

export function catalogSortValue(item:ShelfPreview,sort:CatalogSort,counters?:CatalogCounters,copied?:number){
 switch(sort){
  case "downloads":return counters?.downloads;
  case "usage":return counters?.usage;
  case "likes":return item.metrics?.positive_reviews;
  case "reviews":{
   const {positive_reviews=0,negative_reviews=0,review_count=0,efficacy}=item.metrics??{};
   return review_count>0&&typeof efficacy==="number"?efficacy:positive_reviews+negative_reviews>0?100*positive_reviews/(positive_reviews+negative_reviews):undefined;
  }
  case "hype":return item.metrics?.hypes;
  case "copied":return copied??0;
  default:return undefined;
 }
}
export function compareCatalogItems(a:ShelfPreview,b:ShelfPreview,sort:CatalogSort,counters:Readonly<Record<string,CatalogCounters>>,copies:Readonly<Record<string,number>>){
 if(sort==="az"||sort==="za")return a.title.localeCompare(b.title,"pt-BR")*(sort==="za"?-1:1);
 if(sort==="top")return 0;
 const av=catalogSortValue(a,sort,a.resourceKey?counters[a.resourceKey]:undefined,copies[a.href]);
 const bv=catalogSortValue(b,sort,b.resourceKey?counters[b.resourceKey]:undefined,copies[b.href]);
 if(av===undefined||bv===undefined)return Number(av===undefined)-Number(bv===undefined);
 return bv-av||(sort==="reviews"?(b.metrics?.review_count??0)-(a.metrics?.review_count??0):0);
}
