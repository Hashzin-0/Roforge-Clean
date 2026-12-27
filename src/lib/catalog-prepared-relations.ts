import type {Resource} from "./community/resource-keys";

export const PREPARED_RELATIONS_VERSION=1;
export const PREPARED_RELATIONS_LIMIT=12;
export const PREPARED_RELATIONS_BUCKETS=64;
export type PreparedSuggestion=Resource&{reason:string;shared_tags:string[]};
type DisplayResource=Omit<Resource,"description"|"owner_id"> & {description:string};
type RankedRef=[number,string[]];
export type PreparedRelationsIndex={version:number;targets:DisplayResource[];groups:RankedRef[][]};
export type PreparedRelationsBucket={version:number;sources:Record<string,number>};

const compare=new Intl.Collator("pt-BR",{numeric:true,sensitivity:"base"});
const tagKey=(text:string)=>text.normalize("NFC").trim().toLocaleLowerCase("pt-BR");
const candidatePerTag=24;

export function preparedRelationBucket(key:string){
 let hash=17;
 for(let i=0;i<key.length;i++)hash=(Math.imul(hash,31)+key.charCodeAt(i))>>>0;
 return hash%PREPARED_RELATIONS_BUCKETS;
}

/** Build-time only. Index bounded tag pools and reuse one rank per metadata profile. */
export function prepareResourceRelations(records:readonly Resource[]){
 const ordered=[...records].sort((a,b)=>compare.compare(a.title,b.title)||a.key.localeCompare(b.key));
 const rows=ordered.map(item=>({item,category:tagKey(item.category),tags:new Set(item.tags.map(tagKey).filter(Boolean))}));
 const tags=new Map<string,number[]>(), categories=new Map<string,number[]>();
 const keep=(index:Map<string,number[]>, key:string, rank:number)=>{
  const list=index.get(key);
  if(!list){index.set(key,[rank]);return;}
  if(list.length<candidatePerTag)list.push(rank);
 };
 for(let i=0;i<rows.length;i++){
  for(const tag of rows[i].tags){
   keep(tags,tag,i);keep(categories,tag+"\0"+rows[i].category,i);
  }
 }
 const profiles=new Map<string,number>(), targets:DisplayResource[]=[], lookup=new Map<number,number>();
 const groups:RankedRef[][]=[];
 const buckets=Array.from({length:PREPARED_RELATIONS_BUCKETS},()=>(
  {version:PREPARED_RELATIONS_VERSION,sources:Object.create(null) as Record<string,number>}
 ));
 for(const row of rows){
  // Metadata order is immaterial; the ranking is stable across equal revisions.
  const terms=[...row.tags].sort();
  if(!terms.length)continue;
  const key=JSON.stringify([row.item.kind,row.category,terms]);
  let profile=profiles.get(key);
  if(profile===undefined){
   const candidates=new Set<number>();
   for(const tag of terms){
    for(const i of tags.get(tag)??[])candidates.add(i);
    for(const i of categories.get(tag+"\0"+row.category)??[])candidates.add(i);
   }
   const scored=[...candidates].map(i=>{
    const candidate=rows[i], shared=terms.filter(tag=>candidate.tags.has(tag));
    return {i,shared,score:shared.length*3+(candidate.category===row.category?2:0)+(candidate.item.kind===row.item.kind?0:1)};
   }).sort((a,b)=>b.score-a.score||a.i-b.i);
   // Keep reserves so filtering self or an unpublished target does not shrink the row unnecessarily.
   profile=groups.length;
   profiles.set(key,profile);
   groups.push(scored.slice(0,PREPARED_RELATIONS_LIMIT*2).map(({i,shared})=>{
    let target=lookup.get(i);
    if(target===undefined){
     const {key,title,description,kind,tags,category,url,version,author}=rows[i].item;
     target=targets.length;lookup.set(i,target);
     targets.push({key,title,description,kind,tags,category,url,version,author});
    }
    return [target,shared];
   }));
  }
  buckets[preparedRelationBucket(row.item.key)].sources[row.item.key]=profile;
 }
 return {index:{version:PREPARED_RELATIONS_VERSION,targets,groups} satisfies PreparedRelationsIndex,buckets};
}

export function selectPreparedRelations(index:PreparedRelationsIndex|undefined,bucket:PreparedRelationsBucket|undefined,key:string,eligible:(key:string)=>boolean=()=>true):PreparedSuggestion[]{
 if(!index||!bucket||index.version!==PREPARED_RELATIONS_VERSION||bucket.version!==PREPARED_RELATIONS_VERSION||!Object.hasOwn(bucket.sources,key))return [];
 const rows=index.groups[bucket.sources[key]]??[];
 const result:PreparedSuggestion[]=[];
 for(const [id,tags] of rows){
  const item=index.targets[id];
  if(!item||item.key===key||!eligible(item.key))continue;
  result.push({...item,owner_id:null,shared_tags:tags,reason:"Tags em comum: "+tags.slice(0,3).join(", ")});
  if(result.length>=PREPARED_RELATIONS_LIMIT)break;
 }
 return result;
}
