import {slugifyAuthor} from "@/lib/catalog-author-links";
import {getCatalogGroupingRecords} from "@/lib/catalog";
import {getAssetGroupingRecords,getVaultGroupingRecords} from "@/lib/resource-catalog";
import {getDirectiveIndex} from "@/lib/directives";
import {getJailbreakIndex} from "@/lib/jailbreaks";
import type {Availability} from "@/lib/resource-lifecycle";

export type BundledPublication={
 kind:string;slug:string;title:string;description:string;author:string;origin?:string;
 authorUrl?:string;sourceUrl?:string;previewUrl?:string;category?:string;
 categories?:readonly string[];tags?:string[];availability?:Availability;
};
type Indexed={ordinal:number;item:BundledPublication};
type AuthorIndex=ReadonlyMap<string,readonly Indexed[]>;

/** The process cache contains only repository-versioned catalog fields, never
 * account/profile rows, permissions, publication state, or signed media. */
let bundledAuthors:Promise<AuthorIndex>|undefined;
export function publicAuthorCatalogIndex():Promise<AuthorIndex>{
 if(!bundledAuthors)bundledAuthors=(async()=>{
  const [catalog,assets,vaults,directives]=await Promise.all([
   getCatalogGroupingRecords(),getAssetGroupingRecords(),getVaultGroupingRecords(),getDirectiveIndex(),
  ]);
  const index=new Map<string,Indexed[]>();
  let ordinal=0;
  const add=(kind:string,record:Omit<BundledPublication,"kind">)=>{
   const {
    slug,title,description,author,origin,authorUrl,sourceUrl,previewUrl,category,categories,tags,availability,
   }=record;
   const authorSlug=slugifyAuthor(author);
   const entries=index.get(authorSlug)??[];
   entries.push({ordinal:ordinal++,item:{kind,slug,title,description,author,origin,authorUrl,sourceUrl,previewUrl,category,categories,tags,availability}});
   index.set(authorSlug,entries);
  };
  for(const item of catalog)add(item.kind,item);
  for(const item of assets.values())add("asset",item);
  for(const item of vaults)add("vault",item);
  for(const item of directives)add("diretriz",item);
  for(const item of getJailbreakIndex())add("jailbreak",item);
  return index;
 })().catch(error=>{bundledAuthors=undefined;throw error;});
 return bundledAuthors;
}

export async function findBundledAuthor(slug:string){
 return (await publicAuthorCatalogIndex()).get(slug)?.[0]?.item.author??null;
}

export function authoredPublications(index:AuthorIndex,slugs:ReadonlySet<string>):BundledPublication[]{
 // Preserve native catalog ordering across linked profiles and display-name matches.
 return [...slugs].flatMap(slug=>index.get(slug)??[]).sort((a,b)=>a.ordinal-b.ordinal).map(x=>x.item);
}
