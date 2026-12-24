"use server";
import {z} from "zod";
import {catalogShelfKinds,type ShelfPage} from "@/lib/catalog-shelf-pagination";
import {getCatalogShelfPage} from "@/lib/catalog-shelves";
import {searchReferenceAssets} from "@/lib/resource-catalog";

const input=z.object({kind:z.enum(catalogShelfKinds),query:z.string().max(80),offset:z.number().int().min(0).max(10000000),alphabetical:z.boolean()}).strict();
export async function searchReferenceShelf(raw:unknown):Promise<ShelfPage>{
 const {kind,query,offset,alphabetical}=input.parse(raw);
 if(kind==="assets")return searchReferenceAssets(query,offset,alphabetical);
 if(!query.trim()&&!alphabetical)return getCatalogShelfPage(kind,offset);
 const term=query.trim().toLocaleLowerCase("pt-BR"),matches:ShelfPage["items"]=[];
 let cursor:number|null=0;
 while(cursor!==null){
  const page=await getCatalogShelfPage(kind,cursor);
  matches.push(...page.items.filter(x=>[x.title,x.description,x.category,x.author].join(" ").toLocaleLowerCase("pt-BR").includes(term)));
  cursor=page.nextOffset;
 }
 if(alphabetical)matches.sort((a,b)=>a.title.localeCompare(b.title,"pt-BR"));
 const items=matches.slice(offset,offset+12);
 return {items,total:matches.length,nextOffset:offset+items.length<matches.length?offset+items.length:null};
}

import {getCatalogEntry} from "@/lib/catalog";
import {firstCodeExample} from "@/lib/skill-detail";
export async function loadReferenceCode(raw:unknown){
 const {kind,slug}=z.object({kind:z.enum(["skill","agent","mcp","api"]),slug:z.string().min(1).max(200)}).strict().parse(raw);
 const item=await getCatalogEntry(kind,slug);
 return firstCodeExample(item?.content)?.code??null;
}
