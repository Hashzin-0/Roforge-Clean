import {getStudioPluginCards} from "@/lib/studio-plugin-catalog";
import {catalogTabHref} from "@/lib/catalog-tabs";
import {z} from "zod";
import {isUsageKey} from "./usage-key";
import {enginePreview} from "@/lib/resource-lifecycle";
import type {SupabaseClient} from "@supabase/supabase-js";
import {getCatalogEntry,getCatalogIndex,type CatalogKind} from "@/lib/catalog";
import {getAssetEntry,getAssetGroupingRecords,getVaultEntry,getVaultIndex} from "@/lib/resource-catalog";
import {getDirectiveBySlug,getDirectiveIndex} from "@/lib/directives";
import {getJailbreakBySlug,getJailbreakIndex} from "@/lib/jailbreaks";

const slug="[a-z0-9]+(?:-[a-z0-9]+)*";
const external=new RegExp("^external:"+slug+"$");
export const ResourceKey=z.string().refine(isUsageKey);
export const DependencyTarget=z.string().min(12).max(180).refine(key=>isUsageKey(key)||external.test(key));
export type Resource={
 key:string;title:string;description:string;kind:string;tags:string[];category:string;url:string;
 owner_id:string|null;author?:string;version?:string;source_url?:string|null
};
export const isExternalKey=(key:string)=>external.test(key);
export const resourceNamespace=(kind:string)=>kind==="asset"?"v3.5":"v3";
export function resourceUrl(key:string):string{
 const parts=key.split(":");
 if(parts[0]==="community")return "/catalogo/comunidade/"+parts[1];
 const kind=parts[1],slug=parts[2];
 if(kind==="asset")return catalogTabHref("assets");
 if(kind==="vault")return "/catalogo/vault/"+slug;
 if(kind==="agent"||kind==="mcp")return "/catalogo/"+kind+"/"+encodeURIComponent(slug);
 if(kind==="engine")return "/engines?tab="+(slug==="geracao-3d"?"geracao":"editor");
 if(kind==="diretriz")return "/catalogo/diretriz/"+slug;

 return "/catalogo/"+kind+"/"+slug;
}
export async function resolveResource(db:SupabaseClient,key:string):Promise<Resource|null>{
 if(!ResourceKey.safeParse(key).success)return null;
 const [scope,kind,slug]=key.split(":");
 if(scope==="community"){
  const {data}=await db.from("community_submissions").select("id,owner_id,kind,title,description,category,tags,version,status,source_url").eq("id",kind).maybeSingle();
  return data?.status==="approved"?{
   key,title:data.title,description:data.description,kind:data.kind,tags:data.tags??[],
   category:data.category,owner_id:data.owner_id,url:resourceUrl(key)+"?namespace="+resourceNamespace(data.kind),
   version:data.version,source_url:data.source_url
  }:null;
 }
 if(kind==="jailbreak"){
  const x=getJailbreakBySlug(slug);
  return x?{key,author:x.author,title:x.title,description:x.description,kind,tags:x.tags,category:x.category,owner_id:null,url:resourceUrl(key),source_url:x.sourceUrl}:null;
 }
 if(["skill","agent","mcp","api"].includes(kind)){
  const x=await getCatalogEntry(kind as CatalogKind,slug);
  return x?{key,author:x.author,title:x.title,description:x.description,kind,tags:x.tags,category:x.category,owner_id:null,url:resourceUrl(key),source_url:x.sourceUrl}:null;
 }
 if(kind==="plugin"){
  const x=getStudioPluginCards().find(item=>item.slug===slug);
  return x?{key,author:x.author,title:x.title,description:x.description,kind,tags:x.tags,category:x.category,owner_id:null,url:resourceUrl(key),version:x.version,source_url:x.sourceUrl}:null;
 }
 if(kind==="asset"){
  const x=await getAssetEntry(slug);
  return x?{key,author:x.author,title:x.title,description:x.description,kind,tags:x.tags,category:x.categories.join(", "),owner_id:null,url:"/catalogo/assets/"+x.categories[0]+"/"+slug,source_url:x.sourceUrl}:null;
 }
 if(kind==="vault"){
  const x=await getVaultEntry(slug);
  return x?{key,author:x.author,title:x.title,description:x.description,kind,tags:x.tags,category:"Vault",owner_id:null,url:resourceUrl(key),version:x.version,source_url:x.sourceUrl}:null;
 }
 if(kind==="engine"){
  const x=enginePreview(slug);
  return x?{key,author:"Roforge",title:x.title,description:x.description,kind,tags:["roblox","engine"],category:"Engine",owner_id:null,url:resourceUrl(key)}:null;
 }
 if(kind==="diretriz"){
  const x=await getDirectiveBySlug(slug);
  return x?{key,author:x.author,title:x.title,description:x.description,kind,tags:x.tags,category:x.scope,owner_id:null,url:resourceUrl(key),source_url:x.sourceUrl}:null;
 }
 return null;
}
export function rankRelated(source:Resource,candidates:Resource[],limit=8):Array<Resource&{shared_tags:string[];reason:string}>{
 const own=new Set(source.tags.map(tag=>tag.toLocaleLowerCase("pt-BR")));
 return candidates.filter(c=>c.key!==source.key).map(c=>{
  const tags=c.tags.filter(tag=>own.has(tag.toLocaleLowerCase("pt-BR")));
  const sameCategory=source.category.toLocaleLowerCase("pt-BR")===c.category.toLocaleLowerCase("pt-BR");
  const score=tags.length*3+(sameCategory?2:0)+(source.kind!==c.kind?1:0);
  return {...c,shared_tags:tags,reason:tags.length?"Tags em comum: "+tags.slice(0,3).join(", "):"Categoria relacionada",score};
 }).filter(c=>c.shared_tags.length>0).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title,"pt-BR")).slice(0,limit).map(({score:unused,...c})=>{void unused;return c;});
}
export async function searchResources(db:SupabaseClient,q:string,limit=20):Promise<Resource[]>{
 return (await searchResourcesBatch(db,[q],limit))[0];
}

/** Resolve several bounded query windows in one pass over the same metadata. */
export async function searchResourcesBatch(db:SupabaseClient,input:string[],limit=20):Promise<Resource[][]>{
 limit=Math.max(0,Math.trunc(limit));
 const terms=input.map(q=>q.trim().toLocaleLowerCase("pt-BR"));
 const results=terms.map(()=>[] as Resource[]);
 const open=new Set(terms.flatMap((q,i)=>q.length>=2?[i]:[]));
 if(!open.size||!limit)return results;

 const communityPromise=Promise.all(terms.map(q=>q.length<2?null:
  db.from("community_submissions").select("id,owner_id,kind,title,description,category,tags,version,source_url").eq("status","approved").ilike("title","%"+q.replace(/[%_]/g,"")+"%").limit(40)));
 const [catalog,assets,vaults,directives,jailbreaks]=await Promise.all([
  getCatalogIndex(),getAssetGroupingRecords(),getVaultIndex(),getDirectiveIndex(),getJailbreakIndex(),
 ]);
 const add=(value:{title:string;description:string;tags:readonly string[]},kind:string,make:()=>Resource)=>{
  if(!open.size)return;
  const text=[value.title,kind,value.description,...value.tags].map(v=>v.toLocaleLowerCase("pt-BR"));
  let row:Resource|undefined;
  for(const i of open){
   if(!text.some(v=>v.includes(terms[i])))continue;
   results[i].push(row??=make());
   if(results[i].length>=limit)open.delete(i);
  }
 };
 for(const x of catalog)add(x,x.kind,()=>{
  const key="catalog:"+x.kind+":"+x.slug;return {key,title:x.title,description:x.description,kind:x.kind,tags:x.tags,category:x.category,owner_id:null,url:resourceUrl(key),source_url:x.sourceUrl};
 });
 for(const x of assets.values()){
  if(!open.size)break;
  add(x,"asset",()=>({key:"catalog:asset:"+x.slug,title:x.title,description:x.description,kind:"asset",tags:x.tags,category:x.categories.join(", "),owner_id:null,url:"/catalogo/assets/"+x.categories[0]+"/"+x.slug,source_url:x.sourceUrl}));
 }
 for(const x of vaults)add(x,"vault",()=>{
  const key="catalog:vault:"+x.slug;return {key,title:x.title,description:x.description,kind:"vault",tags:x.tags,category:"Vault",owner_id:null,url:resourceUrl(key),version:x.version,source_url:x.sourceUrl};
 });
 for(const x of directives)add(x,"diretriz",()=>{
  const key="catalog:diretriz:"+x.slug;return {key,title:x.title,description:x.description,kind:"diretriz",tags:x.tags,category:x.scope,owner_id:null,url:resourceUrl(key),source_url:x.sourceUrl};
 });
 for(const x of jailbreaks)add(x,"jailbreak",()=>{
  const key="catalog:jailbreak:"+x.slug;return {key,title:x.title,description:x.description,kind:"jailbreak",tags:x.tags,category:x.category,owner_id:null,url:resourceUrl(key),source_url:x.sourceUrl};
 });
 const community=await communityPromise;
 for(const i of open){
  const q=terms[i];
  for(const x of community[i]?.data??[]){
   const tags=x.tags??[];
   if(![x.title,x.kind,x.description,...tags].some(v=>v.toLocaleLowerCase("pt-BR").includes(q)))continue;
   const key="community:"+x.id;
   results[i].push({key,title:x.title,description:x.description,kind:x.kind,tags,category:x.category,owner_id:x.owner_id,url:resourceUrl(key)+"?namespace="+resourceNamespace(x.kind),version:x.version,source_url:x.source_url});
   if(results[i].length>=limit)break;
  }
 }
 return results;
}
