import {unstable_cache} from "next/cache";
import {createClient} from "@supabase/supabase-js";
import {catalogThemeForId} from "./catalog-themes";
import type {ShelfPage,ShelfPreview} from "./catalog-shelf-pagination";
import type {CatalogTab} from "./catalog-tabs";
import {SUPABASE_URL} from "./supabase/config";

const tabKinds={
 skills:["skill"],agents:["agent"],mcps:["mcp"],apis:["api"],directives:["diretriz"],vaults:["vault"],assets:["asset"],plugins:["plugin"],
} as const satisfies Partial<Record<CatalogTab,readonly string[]>>;
type CommunityTab=keyof typeof tabKinds;
export type CommunityThemeShelf={id:string;title:string;page:ShelfPage};
type PublicItem={
 id:string;title:string;description:string;category:string;source_url?:string;tags:string[];audit_status?:string;
 author?:{username:string;display_name:string;avatar_url?:string}|null;
 metrics?:ShelfPreview["metrics"];
};
type ThemeRow={kind:string;theme:string;total:number;items:PublicItem[]};
function project(kind:string,item:PublicItem):ShelfPreview{
 const id=encodeURIComponent(item.id),namespace=kind==="asset"?"v3.5":"v3";
 return {
  href:kind==="plugin"?"/catalogo/plugin/"+id:"/catalogo/comunidade/"+id+"?namespace="+namespace,
  title:item.title,description:item.description,category:item.category,origin:"community",
  author:item.author?.display_name,avatarUrl:item.author?.avatar_url,
  authorUrl:item.author?.username?"/perfil/"+encodeURIComponent(item.author.username):undefined,
  tags:item.tags,sourceUrl:item.source_url,availability:"available",auditStatus:item.audit_status,
  submissionId:item.id,resourceKey:"community:"+item.id,metrics:item.metrics,
 };
}

async function readRows(kind:string|null,theme:string|null,offset:number,limit:number,query:string):Promise<ThemeRow[]>{
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)return [];
 const db=createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await db.rpc("roforge_public_community_theme_shelves",{
  p_kind:kind,p_theme:theme,p_offset:offset,p_limit:limit,p_query:query,
 });
 if(error){
  // Do not persist failure in the public cache while the schema is still rolling out.
  throw new Error(error.code);
 }
 return (data??[]) as ThemeRow[];
}
const cachedInitialRows=unstable_cache(()=>readRows(null,null,0,2,""),["catalogo-community-theme-shelves-v1"],{
 revalidate:30,tags:["catalogo-community-theme-shelves"],
});
function projectRows(kind:string,rows:readonly ThemeRow[],offset:number):CommunityThemeShelf[]{
 return rows.flatMap(row=>{
  const theme=catalogThemeForId(kind,row.theme);
  if(!theme||row.kind!==kind)return [];
  const items=row.items.map(item=>project(kind,item));
  const end=offset+items.length;
  return [{id:"community:"+kind+":"+theme.id,title:theme.title+" · Comunidade",page:{items,total:row.total,nextOffset:items.length&&end<row.total?end:null}}];
 });
}
/** Cached public first cards across supported tabs in one bounded read. */
export async function getInitialCommunityThemeShelves():Promise<Partial<Record<CatalogTab,CommunityThemeShelf[]>>>{
 try{
  const rows=await cachedInitialRows();
  const byTab:Partial<Record<CatalogTab,CommunityThemeShelf[]>>={};
  for(const tab of Object.keys(tabKinds) as CommunityTab[]){
   const shelves=projectRows(tabKinds[tab][0],rows,0);
   if(shelves.length)byTab[tab]=shelves;
  }
  return byTab;
 }catch(error){
  console.error("Community shelves unavailable",error instanceof Error?error.message:"unknown");
  return {};
 }
}

/** A separate public community shelf; counts never include bundled resources. */
export async function getCommunityThemeShelves(
 tab:CatalogTab,options:{id?:string;offset?:number;limit?:number;query?:string}={}
):Promise<CommunityThemeShelf[]>{
 if(!Object.hasOwn(tabKinds,tab))return [];
 const kind=tabKinds[tab as CommunityTab][0];
 const namespace="community:"+kind+":";
 if(options.id&&!options.id.startsWith(namespace))return [];
 const theme=options.id?.slice(namespace.length);
 if(theme!==undefined&&!catalogThemeForId(kind,theme))return [];
 const offset=theme?Math.max(0,Math.min(100_000,Math.trunc(options.offset||0))):0;
 const limit=Math.max(1,Math.min(12,Math.trunc(options.limit||2)));
 try{
  return projectRows(kind,await readRows(kind,theme??null,offset,limit,(options.query??"").trim().slice(0,80)),offset);
 }catch(error){
  console.error("Community shelves unavailable",error instanceof Error?error.message:"unknown");
  return [];
 }
}

