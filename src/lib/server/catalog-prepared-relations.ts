import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {gunzipSync} from "node:zlib";
import {preparedRelationBucket,PREPARED_RELATIONS_VERSION,selectPreparedRelations,type PreparedRelationsBucket,type PreparedRelationsIndex} from "../catalog-prepared-relations";

const slots=new Map<number,Promise<PreparedRelationsBucket|undefined>>();
const maxCachedBuckets=8;
let index:Promise<PreparedRelationsIndex|undefined>|undefined;
async function artifact<T extends {version:number}>(suffix:number|"index"):Promise<T|undefined>{
 try{
  const file=await readFile(join(process.cwd(),".generated","catalog-relations-"+suffix+".json.gz"));
  const data=JSON.parse(gunzipSync(file).toString()) as T;
  if(data?.version===PREPARED_RELATIONS_VERSION)return data;
 }catch{
  // No slow request-time recomputation, even if an artifact is missing.
 }
}
function readIndex(){
 if(index)return index;
 const next=artifact<PreparedRelationsIndex>("index").then(data=>
  Array.isArray(data?.targets)&&Array.isArray(data?.groups)?data:undefined);
 index=next;
 void next.then(data=>{if(!data&&index===next)index=undefined;});
 return next;
}

function readBucket(bucket:number){
 const current=slots.get(bucket);
 if(current){slots.delete(bucket);slots.set(bucket,current);return current;}
 const loading=artifact<PreparedRelationsBucket>(bucket).then(data=>data?.sources?data:undefined);
 slots.set(bucket,loading);
 if(slots.size>maxCachedBuckets)slots.delete(slots.keys().next().value!);
 void loading.then(value=>{if(!value&&slots.get(bucket)===loading)slots.delete(bucket);});
 return loading;
}

export async function readPreparedNativeSuggestions(key:string,eligible?:(key:string)=>boolean){
 if(!key.startsWith("catalog:"))return [];
 const [prepared,bucket]=await Promise.all([readIndex(),readBucket(preparedRelationBucket(key))]);
 return selectPreparedRelations(prepared,bucket,key,eligible);
}
