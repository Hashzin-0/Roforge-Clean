"use server";
import {z} from "zod";
import {catalogShelfKinds,type ShelfPage} from "@/lib/catalog-shelf-pagination";
import {validCarouselId} from "@/lib/catalog-carousel-groups";
import {getCatalogCarousels,getCatalogShelfPage} from "@/lib/catalog-shelves";
import {searchReferenceAssets} from "@/lib/resource-catalog";
import {getCatalogPluginShelf} from "@/lib/catalog-plugin-shelf";
import {PLUGIN_ORDERS} from "@/lib/catalog-plugin-shelf-query";

const input=z.object({kind:z.enum(catalogShelfKinds),query:z.string().max(80),offset:z.number().int().min(0).max(10000000),alphabetical:z.boolean(),descending:z.boolean().optional()}).strict();
export async function searchReferenceShelf(raw:unknown):Promise<ShelfPage>{
 const {kind,query,offset,alphabetical,descending}=input.parse(raw);
 if(kind==="assets")return searchReferenceAssets(query,offset,alphabetical,descending);
 if(!query.trim()&&!alphabetical)return getCatalogShelfPage(kind,offset);
 const term=query.trim().toLocaleLowerCase("pt-BR"),matches:ShelfPage["items"]=[];
 const endpointMatch=kind==="apis"&&await roforgeApiMatchesEndpoint(term);
 let cursor:number|null=0;
 while(cursor!==null){
  const page=await getCatalogShelfPage(kind,cursor);
  matches.push(...page.items.filter(x=>[x.title,x.description,x.category,x.author].join(" ").toLocaleLowerCase("pt-BR").includes(term)||(endpointMatch&&x.resourceKey==="catalog:api:"+ROFORGE_API_SLUG)));
  cursor=page.nextOffset;
 }
 if(alphabetical)matches.sort((a,b)=>a.title.localeCompare(b.title,"pt-BR")*(descending?-1:1));
 const items=matches.slice(offset,offset+12);
 return {items,total:matches.length,nextOffset:offset+items.length<matches.length?offset+items.length:null};
}

import {getCatalogEntry,ROFORGE_API_SLUG,roforgeApiMatchesEndpoint} from "@/lib/catalog";
import {firstCodeExample} from "@/lib/skill-detail";
export async function loadReferenceCode(raw:unknown){
 const {kind,slug}=z.object({kind:z.enum(["skill","agent","mcp","api"]),slug:z.string().min(1).max(200)}).strict().parse(raw);
 const item=await getCatalogEntry(kind,slug);
 return firstCodeExample(item?.content)?.code??null;
}


const carouselInput=input.pick({query:true,offset:true,alphabetical:true,descending:true}).extend({
 kind:z.enum(["assets","skills"]),id:z.string().max(32).optional()
}).strict();
export async function searchReferenceCarousels(raw:unknown){
 const {kind,id,...options}=carouselInput.parse(raw);
 if((id&&!validCarouselId(kind,id))||(!id&&options.offset!==0))throw new RangeError("Carrossel inválido");
 return getCatalogCarousels(kind,{...options,id});
}


import {catalogTabSlugs,type CatalogTab} from "@/lib/catalog-tabs";
import {getCommunityThemeShelves} from "@/lib/reference-catalog-community-shelves";
const communityCarouselInput=z.object({
 tab:z.string().refine(v=>Object.hasOwn(catalogTabSlugs,v)),
 query:z.string().max(80),offset:z.number().int().min(0).max(100000),id:z.string().max(100).optional(),strict:z.boolean().optional(),
}).strict();

export async function searchReferenceCommunityCarousels(raw:unknown){
 const {tab,...options}=communityCarouselInput.parse(raw);
 if(options.offset&&!options.id)throw new RangeError("Carrossel inválido");
 return getCommunityThemeShelves(tab as CatalogTab,options);
}

const pluginShelfInput=z.object({
 query:z.string().trim().max(80),offset:z.number().int().min(0).max(100000),
 preview:z.boolean().optional(),order:z.enum(PLUGIN_ORDERS),
}).strict();
export async function searchReferencePluginShelf(raw:unknown):Promise<ShelfPage>{
 return getCatalogPluginShelf(pluginShelfInput.parse(raw));
}
