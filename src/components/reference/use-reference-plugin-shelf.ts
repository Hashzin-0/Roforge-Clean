"use client";

import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {searchReferencePluginShelf} from "@/app/catalogo/reference-actions";
import type {CatalogTab} from "@/lib/catalog-tabs";
import {
 mergePluginShelfPage,nextPluginShelfQuery,pluginShelfFallback,pluginShelfKey,
 type PluginShelfQuery,type PluginShelfSeed,
} from "@/lib/catalog-plugin-shelf-query";
import type {ShelfPage} from "@/lib/catalog-shelf-pagination";

const PAGE_CACHE_LIMIT=8;

/** Mounts no network work outside Todos/Plugins. Colder query pages stay local to the catalog. */
export function useReferencePluginShelf(
 tab:CatalogTab,query:string,order:PluginShelfQuery["order"],enabled:boolean,initial?:PluginShelfSeed,
){
 const [pages,setPages]=useState<Record<string,PluginShelfSeed>>(()=>initial?{[pluginShelfKey("","recent")]:initial}:{});
 const [failed,setFailed]=useState<{key:string;request:PluginShelfQuery}>();
 const requests=useRef(new Map<string,Promise<ShelfPage>>());
 const attempts=useRef(new Set<string>());
 const [pending,setPending]=useState("");
 const key=pluginShelfKey(query,order);
 const page=pages[key];
 const options=enabled?nextPluginShelfQuery(tab,query,order,page):null;
 const offset=options?.offset;
 const preview=options?.preview===true;

 const load=useCallback((args:PluginShelfQuery)=>{
  const id=JSON.stringify(args);
  const existing=requests.current.get(id);
  if(existing)return existing;
  const request=searchReferencePluginShelf(args);
  requests.current.set(id,request);
  void request.finally(()=>requests.current.delete(id)).catch(()=>{});
  return request;
 },[]);

 const commit=useCallback((id:string,next:ShelfPage,args:PluginShelfQuery)=>{
  setPages(previous=>{
   const { [id]:current,...unrelated }=previous;
   // A late Todos preview may not overwrite the fuller Plugins page.
   if(args.preview===true&&current&&!current.preview)return previous;
   const older=Object.entries(unrelated).slice(-(PAGE_CACHE_LIMIT-1));
   return {...Object.fromEntries(older),[id]:{
    page:mergePluginShelfPage(current?.page,next,args.offset),preview:args.preview===true,
   }};
  });
 },[]);

 useEffect(()=>{
  if(offset===undefined||failed?.key===key)return;
  let active=true;
  const args={query,order,offset,preview};
  load(args)
   .then(next=>{if(active)commit(key,next,args);})
   .catch(()=>{if(active)setFailed({key,request:args});});
  return()=>{active=false;};
 },[query,order,offset,preview,key,failed,load,commit]);

 function preparation(next:CatalogTab){
  return enabled?nextPluginShelfQuery(next,query,order,page):null;
 }
 async function prepare(next:CatalogTab){
  const args=preparation(next);
  if(!args)return;
  // Cache only under the query/order captured for this request; a superseded
  // tab can warm its own cache, but cannot change the selected category.
  const result=await load(args);
  commit(key,result,args);
  setFailed(current=>current?.key===key?undefined:current);
 }
 async function more(request?:PluginShelfQuery){
  const from=page?.page.nextOffset;
  if(attempts.current.has(key)||!request&&(from==null||offset!==undefined))return;
  const args=request??{query,order,offset:from!};
  attempts.current.add(key);
  setPending(key);
  try{commit(key,await load(args),args);setFailed(current=>current?.key===key?undefined:current);}
  catch{setFailed({key,request:args});}
  finally{attempts.current.delete(key);setPending(current=>current===key?"":current);}
 }
 const fallback=useMemo(()=>pluginShelfFallback(query),[query]);
 return {
  page:page?.page??fallback,more,preparation,prepare,
  loading:(offset!==undefined&&failed?.key!==key)||pending===key,failed:failed?.key===key,
  retry:()=>{if(failed?.key===key)void more(failed.request);},
 };
}
