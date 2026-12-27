import {getStudioPluginCards} from "@/lib/studio-plugin-catalog";
import {catalogTabHref} from "@/lib/catalog-tabs";
import {z} from "zod";
import {isUsageKey} from "./usage-key";
import {enginePreview} from "@/lib/resource-lifecycle";
import type {SupabaseClient} from "@supabase/supabase-js";
import {getCatalogEntry,getCatalogIndex,type CatalogKind} from "@/lib/catalog";
import {getAssetEntry,getAssetIndex,getVaultEntry,getVaultIndex} from "@/lib/resource-catalog";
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
 const query=q.trim().toLocaleLowerCase("pt-BR");
 if(query.length<2)return [];
 const rows:Resource[]=[];
 const [c,assets,vaults,directives,jailbreaks,community]=await Promise.all([
  getCatalogIndex(),getAssetIndex(),getVaultIndex(),getDirectiveIndex(),getJailbreakIndex(),
  db.from("community_submissions").select("id,owner_id,kind,title,description,category,tags,version,source_url").eq("status","approved").ilike("title","%"+query.replace(/[%_]/g,"")+"%").limit(40)
 ]);
 for(const x of c)rows.push({key:"catalog:"+x.kind+":"+x.slug,title:x.title,description:x.description,kind:x.kind,tags:x.tags,category:x.category,owner_id:null,url:resourceUrl("catalog:"+x.kind+":"+x.slug),source_url:x.sourceUrl});
 for(const x of assets)rows.push({key:"catalog:asset:"+x.slug,title:x.title,description:x.description,kind:"asset",tags:x.tags,category:x.categories.join(", "),owner_id:null,url:"/catalogo/assets/"+x.categories[0]+"/"+x.slug,source_url:x.sourceUrl});
 for(const x of vaults)rows.push({key:"catalog:vault:"+x.slug,title:x.title,description:x.description,kind:"vault",tags:x.tags,category:"Vault",owner_id:null,url:resourceUrl("catalog:vault:"+x.slug),source_url:x.sourceUrl});
 for(const x of directives)rows.push({key:"catalog:diretriz:"+x.slug,title:x.title,description:x.description,kind:"diretriz",tags:x.tags,category:x.scope,owner_id:null,url:resourceUrl("catalog:diretriz:"+x.slug),source_url:x.sourceUrl});
 for(const x of jailbreaks)rows.push({key:"catalog:jailbreak:"+x.slug,title:x.title,description:x.description,kind:"jailbreak",tags:x.tags,category:x.category,owner_id:null,url:resourceUrl("catalog:jailbreak:"+x.slug),source_url:x.sourceUrl});
 for(const x of community.data??[])rows.push({key:"community:"+x.id,title:x.title,description:x.description,kind:x.kind,tags:x.tags??[],category:x.category,owner_id:x.owner_id,url:resourceUrl("community:"+x.id)+"?namespace="+resourceNamespace(x.kind),version:x.version,source_url:x.source_url});
 return rows.filter(r=>[r.title,r.kind,r.description,...r.tags].some(s=>s.toLocaleLowerCase("pt-BR").includes(query))).slice(0,limit);
}
