import {cache} from "react";
import {unstable_cache} from "next/cache";
import {getCatalogIndex,type CatalogKind} from "./catalog";
import {getDirectiveIndex} from "./directives";
import {getJailbreakIndex} from "./jailbreaks";
import {getAssetEntry,getVaultIndex} from "./resource-catalog";
import {getStudioPluginCards} from "./studio-plugin-catalog";
import {officialStudioPreview} from "./official-studio-plugin";
import {shelfAssetPreview} from "./catalog-shelf-projection";
import type {ShelfPreview} from "./catalog-shelf-pagination";
import {isUsageKey} from "./community/usage-key";
import {adminClient,type DB} from "./server/community-phase4-core";
import {HYPE_KINDS,HYPE_LIMIT,HYPE_SAMPLE_LIMIT,comparePublicHype,hypeTabByKind,isHypeKind,type HypeKind,type RankedShelfPreview,type ReferenceHypeSnapshot} from "./catalog-hype";
import type {CatalogTab} from "./catalog-tabs";
import {publicHypeTag} from "./catalog-public-scopes";

type NativePreview=ShelfPreview&{resourceKey:string};
type RankedRow={resource_key:string;resource_kind:HypeKind;hypes:number;entry?:{
 id:string;title:string;description:string;category:string;tags:string[]|null;source_url:string|null;
 audit_status:string;review_count:number;efficacy:number;positive_reviews:number;negative_reviews:number;
 author:{display_name:string;username:string;avatar_url:string|null}|null;
}|null};

function kindOf(key:string){const kind=key.split(":")[1];return key.startsWith("catalog:")&&isUsageKey(key)&&isHypeKind(kind)?kind:null;}
export async function resolveNativeHype(key:string):Promise<NativePreview|null>{
 const kind=kindOf(key);
 if(!kind)return null;
 const slug=key.split(":")[2],href="/catalogo/"+kind+"/"+encodeURIComponent(slug);
 if(kind==="asset"){
  const item=await getAssetEntry(slug);
  return item?{...shelfAssetPreview(item),resourceKey:key}:null;
 }
 if(kind==="vault"){
  const x=(await getVaultIndex()).find(item=>item.slug===slug);
  return x?{href,resourceKey:key,title:x.title,description:x.description,category:x.version,origin:x.origin,author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:x.availability??"available",sourceUrl:x.sourceUrl,downloadUrl:x.availability==="available"&&x.redistribution==="permitted"&&(x.delivery==="local-markdown-v1"||["doom","vanta-v2-5"].includes(x.slug))?"/api/v3/vaults/"+encodeURIComponent(slug)+"/archive":undefined}:null;
 }
 if(kind==="diretriz"){
  const x=(await getDirectiveIndex()).find(item=>item.slug===slug);
  return x?{href,resourceKey:key,title:x.title,description:x.description,category:x.scope,origin:x.origin,author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:"available",sourceUrl:x.sourceUrl,downloadUrl:"/api/v3/catalog/diretriz/"+encodeURIComponent(slug)+"/file"}:null;
 }
 if(kind==="jailbreak"){
  const x=getJailbreakIndex().find(item=>item.slug===slug);
  return x?{href,resourceKey:key,title:x.title,description:x.description,category:x.category,origin:x.origin,author:x.author,tags:x.tags,availability:"available",sourceUrl:x.sourceUrl}:null;
 }
 if(kind==="plugin"&&slug==="roforge-studio")return {...officialStudioPreview(),resourceKey:key};
 const x=(kind==="plugin"?getStudioPluginCards():await getCatalogIndex(kind as CatalogKind)).find(item=>item.slug===slug);
 if(!x)return null;
 return {href,resourceKey:key,title:x.title,description:x.description,category:x.category,origin:x.origin,author:x.author,
  authorUrl:x.authorUrl,tags:x.tags,availability:x.availability??"available",sourceUrl:x.sourceUrl,
  downloadUrl:!x.availability||x.availability==="available"?x.downloadUrl:undefined};
}

export function projectCommunityHype(row:RankedRow):RankedShelfPreview|null{
 const x=row.entry;
 if(!x||row.resource_kind==="jailbreak")return null;
 const namespace=row.resource_kind==="asset"?"v3.5":"v3";
 return {referenceKind:hypeTabByKind[row.resource_kind],resourceKey:row.resource_key,submissionId:x.id,
  href:row.resource_kind==="plugin"?"/catalogo/plugin/"+encodeURIComponent(x.id):
    "/catalogo/comunidade/"+encodeURIComponent(x.id)+"?namespace="+namespace,
  title:x.title,description:x.description,category:x.category,tags:x.tags??[],origin:"community",
  author:x.author?.display_name,authorUrl:x.author?"/perfil/"+encodeURIComponent(x.author.username):undefined,
  avatarUrl:x.author?.avatar_url??undefined,sourceUrl:x.source_url??undefined,availability:"available",auditStatus:x.audit_status,
  metrics:{hypes:row.hypes,review_count:x.review_count,efficacy:x.efficacy,
    positive_reviews:x.positive_reviews,negative_reviews:x.negative_reviews}};
}

function matchesTerm(x:ShelfPreview,term:string){
 return !term||[x.title,x.description,x.category,x.author,...(x.tags??[])].some(v=>v?.toLocaleLowerCase("pt-BR").includes(term));
}

export async function loadReferenceHype(db:DB,kinds:readonly HypeKind[],term=""):Promise<ReferenceHypeSnapshot>{
 const snapshot:ReferenceHypeSnapshot={};
 for(const kind of kinds)snapshot[hypeTabByKind[kind]]=[];
 const needle=term.trim().slice(0,80).toLocaleLowerCase("pt-BR");
 // Read a small, deterministic top window per kind. Additional windows are
 // needed only when retired native keys or search terms remove candidates. The
 // rank intentionally searches a bounded top sample, never the entire catalog.
 const seen=new Set<string>();
 let pending=[...kinds];
 const windowSize=HYPE_LIMIT;
 for(let offset=0;pending.length&&offset<HYPE_SAMPLE_LIMIT;offset+=windowSize){
  const query=await db.rpc("read_catalog_hype",{
   p_kinds:pending,p_offset:offset,p_limit:windowSize,
  });
  if(query.error)throw query.error;
  const rows=(query.data??[]) as RankedRow[];
  const counts=new Map<HypeKind,number>();
  for(const row of rows)counts.set(row.resource_kind,(counts.get(row.resource_kind)??0)+1);
  const projected=await Promise.all(rows.map(async row=>{
   if(!isHypeKind(row.resource_kind)||row.hypes<=0)return null;
   if(row.entry)return projectCommunityHype(row);
   if(kindOf(row.resource_key)!==row.resource_kind)return null;
   const item=await resolveNativeHype(row.resource_key);
   return item&&item.availability==="available"?
    {...item,referenceKind:hypeTabByKind[row.resource_kind],metrics:{hypes:row.hypes}}:null;
  }));
  for(const item of projected){
   if(!item||!item.resourceKey||seen.has(item.resourceKey)||!matchesTerm(item,needle))continue;
   seen.add(item.resourceKey);
   const shelf=snapshot[item.referenceKind]!;
   if(shelf.length<HYPE_LIMIT)shelf.push(item);
  }
  pending=pending.filter(kind=>counts.get(kind)===windowSize&&snapshot[hypeTabByKind[kind]]!.length<HYPE_LIMIT);
 }
 for(const items of Object.values(snapshot))items.sort(comparePublicHype);
 if(kinds.length>1)snapshot.all=Object.values(snapshot).flat().sort(comparePublicHype).slice(0,HYPE_LIMIT);
 return snapshot;
}

// Next persists actual entries by category. Coalesce simultaneous cache misses
// within a worker so cold Todos does not have to fan out a database call per tab.
let hypeMisses=new Map<HypeKind,Array<{resolve:(rows:RankedShelfPreview[])=>void;reject:(error:unknown)=>void}>>();
let hypeBatchQueued=false;
function loadHypeKind(kind:HypeKind){
 return new Promise<RankedShelfPreview[]>((resolve,reject)=>{
  const waiters=hypeMisses.get(kind)??[];
  waiters.push({resolve,reject});hypeMisses.set(kind,waiters);
  if(hypeBatchQueued)return;
  hypeBatchQueued=true;
  setTimeout(()=>{
   const batch=hypeMisses;hypeMisses=new Map();hypeBatchQueued=false;
   const db=adminClient();
   const snapshot=db?loadReferenceHype(db,[...batch.keys()]):Promise.reject(new Error("Ranking indisponível"));
   void snapshot.then(result=>{
    for(const [kind,waiters] of batch)for(const waiter of waiters)waiter.resolve(result[hypeTabByKind[kind]]??[]);
   },error=>{
    for(const waiters of batch.values())for(const waiter of waiters)waiter.reject(error);
   });
  },0);
 });
}
const deployment=process.env.VERCEL_GIT_COMMIT_SHA??process.env.GITHUB_SHA??"local";
const cacheByKind=new Map(HYPE_KINDS.map(kind=>[kind,unstable_cache(
 ()=>loadHypeKind(kind),["reference-catalog-public-hype-v2",deployment,kind],{tags:[publicHypeTag(kind)],revalidate:30},
)]));
const rankedAll=(buckets:RankedShelfPreview[][])=>buckets.flat().sort(comparePublicHype).slice(0,HYPE_LIMIT);

export const getInitialReferenceHype=cache(async():Promise<ReferenceHypeSnapshot>=>{
 const snapshot:ReferenceHypeSnapshot={};
 const settled=await Promise.allSettled(HYPE_KINDS.map(kind=>cacheByKind.get(kind)!()));
 for(const [index,result] of settled.entries()){
  if(result.status==="fulfilled")snapshot[hypeTabByKind[HYPE_KINDS[index]]]=result.value;
 }
 const available=Object.values(snapshot);
 if(available.length)snapshot.all=rankedAll(available);
 return snapshot;
});

export async function getReferenceHypeServer(tab:CatalogTab,term=""):Promise<RankedShelfPreview[]>{
 const kinds=tab==="all"?HYPE_KINDS:HYPE_KINDS.filter(kind=>hypeTabByKind[kind]===tab);
 if(term.trim()){
  const db=adminClient();
  if(!db)throw Error("Ranking indisponível");
  return (await loadReferenceHype(db,kinds,term))[tab]??[];
 }
 const results=await Promise.all(kinds.map(kind=>cacheByKind.get(kind)!()));
 return tab==="all"?rankedAll(results):results[0]??[];
}
