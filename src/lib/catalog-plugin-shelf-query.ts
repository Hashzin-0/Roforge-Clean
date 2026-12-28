import type {CatalogTab} from "./catalog-tabs";
import type {ShelfPage} from "./catalog-shelf-pagination";
import {officialStudioPreview} from "./official-studio-plugin";

// Todos shows at most two cards: Roforge Studio plus one community preview.
export const PLUGIN_PREVIEW_SIZE=1;
export const PLUGIN_PAGE_SIZE=12;
export const PLUGIN_ALL_VISIBLE=PLUGIN_PREVIEW_SIZE+1;
export const PLUGIN_ORDERS=["recent","az","za"] as const;
export type PluginShelfQuery={query:string;offset:number;preview?:boolean;order:typeof PLUGIN_ORDERS[number]};
export type PluginShelfSeed={page:ShelfPage;preview:boolean};
export const pluginSeedQuery=(tab:CatalogTab):PluginShelfQuery|null=>
 tab==="all"||tab==="plugins"?{query:"",offset:0,preview:tab==="all",order:"recent"}:null;
export const pluginShelfKey=(query:string,order:PluginShelfQuery["order"])=>JSON.stringify([query.trim(),order]);

export function nextPluginShelfQuery(
 tab:CatalogTab,query:string,order:PluginShelfQuery["order"],seed?:PluginShelfSeed,
):PluginShelfQuery|null{
 if(tab!=="all"&&tab!=="plugins")return null;
 if(!seed)return {query,offset:0,order,preview:tab==="all"};
 if(tab==="plugins"&&seed.preview&&seed.page.nextOffset!==null)
  return {query,offset:seed.page.nextOffset,order};
 return null;
}

export function mergePluginShelfPage(previous:ShelfPage|undefined,next:ShelfPage,offset:number):ShelfPage{
 if(!previous||offset===0)return next;
 const items=new Map(previous.items.map(item=>[item.href,item]));
 for(const item of next.items)items.set(item.href,item);
 return {...next,items:[...items.values()]};
}

export function pluginShelfFallback(query:string):ShelfPage{
 const official=officialStudioPreview();
 const matches=[official.title,official.description].join(" ").toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR"));
 return {items:matches?[official]:[],total:matches?1:0,nextOffset:null};
}
