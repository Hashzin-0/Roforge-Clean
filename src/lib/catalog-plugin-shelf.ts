import {unstable_cache} from "next/cache";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {SUPABASE_URL} from "./supabase/config";
import {officialStudioPreview} from "./official-studio-plugin";
import {pluginShelfTag} from "./catalog-public-scopes";
import type {ShelfPage,ShelfPreview} from "./catalog-shelf-pagination";
import {PLUGIN_PAGE_SIZE,PLUGIN_PREVIEW_SIZE,type PluginShelfQuery} from "./catalog-plugin-shelf-query";

type Row={
 id:string;title:string;description:string;category:string;source_url?:string;tags?:string[];audit_status?:string;
 availability:ShelfPreview["availability"];author?:{username:string;display_name:string;avatar_url?:string}|null;
 metrics?:ShelfPreview["metrics"];
};
type Page={items:Row[];total:number};
const empty:Page={items:[],total:0};

/** Compatibility while the SQL migration reaches PostgREST's schema cache. */
async function queryPluginWithoutRpc(db:SupabaseClient,query:string,offset:number,limit:number,order:PluginShelfQuery["order"]):Promise<Page>{
 const signal=AbortSignal.timeout(5000);
 let rows=db.from("community_submissions").select(
  "id,owner_id,title,description,category,source_url,tags,audit_status,availability",{count:"exact"},
 ).eq("kind","plugin").eq("status","approved");
 if(query){
  // Quote the PostgREST logical-filter expression and escape all regex
  // metacharacters. %, _, and * remain literal search characters.
  const literal=query.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const quoted='"'+literal.replace(/[\\"]/g,char=>"\\"+char)+'"';
  rows=rows.or("title.imatch."+quoted+",description.imatch."+quoted);
 }
 rows=order==="recent"?rows.order("published_at",{ascending:false,nullsFirst:false}):rows.order("title",{ascending:order==="az"});
 const {data,error,count}=await rows.order("id",{ascending:false}).range(offset,offset+limit-1).abortSignal(signal);
 if(error)throw new Error("Plugin shelf compatibility: "+error.code);
 const entries=data??[];
 if(!entries.length)return {items:[],total:count??0};
 const ownerIds=[...new Set(entries.flatMap(row=>row.owner_id?[row.owner_id]:[]))];
 const [authors,metrics]=await Promise.all([
  ownerIds.length?db.from("profiles").select("id,username,display_name,avatar_url").in("id",ownerIds).abortSignal(signal):Promise.resolve({data:[],error:null}),
  db.from("community_metrics").select("submission_id,hypes,positive_reviews,negative_reviews,review_count,efficacy").in("submission_id",entries.map(row=>row.id)).abortSignal(signal),
 ]);
 if(authors.error||metrics.error)throw new Error("Plugin shelf compatibility unavailable");
 const byOwner=new Map((authors.data??[]).map(({id,...author})=>[id,author]));
 const byEntry=new Map((metrics.data??[]).map(({submission_id,...values})=>[submission_id,values]));
 return {total:count??entries.length,items:entries.map(({owner_id,...row})=>({
  ...row,author:byOwner.get(owner_id),metrics:byEntry.get(row.id),
 }))};
}

async function queryPluginShelf(query:string,offset:number,limit:number,order:PluginShelfQuery["order"]):Promise<Page>{
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key)return empty;
 const db=createClient(SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await db.rpc("roforge_public_plugin_shelf",{
  p_query:query,p_offset:offset,p_limit:limit,p_order:order,
 }).abortSignal(AbortSignal.timeout(5000));
 if(error?.code==="PGRST202")return queryPluginWithoutRpc(db,query,offset,limit,order);
 if(error)throw new Error("Plugin shelf: "+error.code);
 return (data?.[0] as Page|undefined)??empty;
}

// Anonymous card DTO only. Avoid unbounded cache keys for arbitrary queries/offsets.
const cachedPluginFirstPage=unstable_cache(
 (limit:number,order:PluginShelfQuery["order"])=>queryPluginShelf("",0,limit,order),
 ["catalogo-plugin-shelf-v1"],
 {revalidate:30,tags:[pluginShelfTag]},
);

export async function getCatalogPluginShelf({query,offset,order,preview=false}:PluginShelfQuery):Promise<ShelfPage>{
 const term=query.trim().slice(0,80);
 const limit=preview?PLUGIN_PREVIEW_SIZE:PLUGIN_PAGE_SIZE;
 const page=!term&&offset===0?await cachedPluginFirstPage(limit,order):await queryPluginShelf(term,offset,limit,order);
 const official=officialStudioPreview();
 const showOfficial=[official.title,official.description].join(" ").toLocaleLowerCase("pt-BR").includes(term.toLocaleLowerCase("pt-BR"));
 const items: ShelfPreview[]=page.items.map(x=>({
  href:"/catalogo/plugin/"+encodeURIComponent(x.id),title:x.title,description:x.description,category:x.category,
  origin:"community",author:x.author?.display_name,avatarUrl:x.author?.avatar_url,
  authorUrl:x.author?.username?"/perfil/"+encodeURIComponent(x.author.username):undefined,
  tags:x.tags,sourceUrl:x.source_url,availability:x.availability??"available",auditStatus:x.audit_status,
  submissionId:x.id,resourceKey:"community:"+x.id,metrics:x.metrics,
 }));
 const end=offset+items.length;
 if(showOfficial&&offset===0)items.unshift(official);
 return {items,total:page.total+Number(showOfficial),nextOffset:end>offset&&end<page.total?end:null};
}
