import {Buffer} from "node:buffer";
import {createHash} from "node:crypto";
import {cache} from "react";
import {getCatalogEntry,getCatalogFile} from "@/lib/catalog";
import {getLiveVaults} from "@/lib/resource-catalog";
import {getLocalVaultNotes,isDoomTextSource,isPlainVaultPath,mountPath,readDoomMountedEntry,readLocalVaultNote} from "@/lib/doom-mounted-vaults";

export const syncPageSize=100;
const maxFiles=2_000,maxFileBytes=512_000,maxTotalBytes=20_000_000;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export type SyncKind="vault"|"skill";
type SyncFileSource={path:string; read:()=>Promise<Buffer|null>};
type SyncResource={kind:SyncKind;slug:string;title:string;files:SyncFileSource[]};
const digest=(data:Buffer|string)=>createHash("sha256").update(data).digest("hex");
const disallowedLocal=/[\\/:?*"<>|#%\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u;
const device=/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/iu;
const reserved=/^(?:obsidian|git|codex|claude|gemini|cursor|github|skills|agents|plugins|templates|templater)$/iu;
function validNote(path:string){
 if(Buffer.byteLength(path)>480||!isPlainVaultPath(path)||path.normalize("NFC")!==path)return false;
 const parts=path.split("/");
 return parts.length<=12&&parts.every((part,index)=>{
  const normalized=part.normalize("NFKC");
  return part.trim()===part&&Buffer.byteLength(part)<=180&&!normalized.startsWith(".")&&
   !normalized.endsWith(".")&&!disallowedLocal.test(normalized)&&!device.test(normalized)&&
   (index===parts.length-1||!reserved.test(normalized));
 });
}
export function syncResourceKey(params:URLSearchParams):{kind:SyncKind;slug:string}|null{
 if(params.getAll("kind").length!==1||params.getAll("slug").length!==1)return null;
 const kind=params.get("kind"),slug=params.get("slug");
 return (kind==="vault"||kind==="skill")&&slug&&slug.length<=90&&slugPattern.test(slug)?{kind,slug}:null;
}

const discoverSyncResource=cache(async(kind:SyncKind,slug:string):Promise<SyncResource|null>=>{
 if(kind==="vault"){
  const live=await getLiveVaults(),vault=live.find(item=>item.slug===slug);
  if(!vault||vault.availability!=="available"||vault.redistribution!=="permitted")return null;
  if(slug!=="doom"&&!isDoomTextSource(vault))return null;
  // The private or runnable legacy Doom tree is never sprayed into user vaults by this feed.
  const sources=slug==="doom"?live.filter(isDoomTextSource):[vault];
  const files:SyncFileSource[]=[];
  for(const source of sources){
   const rows=await getLocalVaultNotes(source.slug,source.itemCount);
   for(const row of rows){
    const path=slug==="doom"?mountPath(source.slug,row.path):row.path;
    if(!validNote(path)||row.size>maxFileBytes)continue;
    files.push({path,read:()=>slug==="doom"?readDoomMountedEntry(source.slug,row,rows):
     readLocalVaultNote(source.slug,row.path,row.size)});
   }
  }
  return {kind,slug,title:vault.title,files};
 }
 const skill=await getCatalogEntry("skill",slug);
 if(!skill||skill.origin!=="own"||skill.availability!=="available"||
    !skill.files?.some(file=>file.path==="SKILL.md"&&file.downloadable&&file.size<=maxFileBytes))return null;
 // Local sync treats a skill as a note excerpt only. No runtime, agent instructions
 // registration, additional dependencies, plugin hooks or arbitrary package entries.
 return {kind,slug,title:skill.title,files:[{path:"SKILL.referencia.md",read:async()=>{
  const file=await getCatalogFile("skill",slug,"SKILL.md");
  return file?Buffer.from(file.content,"utf8"):null;
 }}]};
});

type Item={path:string;bytes:number;sha256:string;url:string};
export const getSyncSnapshot=cache(async(kind:SyncKind,slug:string)=>{
 const found=await discoverSyncResource(kind,slug);
 if(!found)return null;
 if(found.files.length>maxFiles)throw new Error("SYNC_LIMIT");
 const sorted=[...found.files].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const files:Item[]=[];const unique=new Set<string>();let total=0;
 for(const f of sorted){
  const normalized=f.path.normalize("NFC").toLowerCase();
  if(unique.has(normalized))throw new Error("SYNC_DUPLICATE_PATH");
  unique.add(normalized);
  const bytes=await f.read();
  if(!bytes||bytes.length===0||bytes.length>maxFileBytes)throw new Error("SYNC_NOTE_UNAVAILABLE");
  total+=bytes.length;if(total>maxTotalBytes)throw new Error("SYNC_LIMIT");
  const url="/api/v3/resource-sync/file?kind="+kind+"&slug="+encodeURIComponent(slug)+"&path="+encodeURIComponent(f.path);
  files.push({path:f.path,bytes:bytes.length,sha256:digest(bytes),url});
 }
 const revision=digest(JSON.stringify(files));
 return {resource:{kind,slug,title:found.title},files,revision};
});

export async function readSyncText(kind:SyncKind,slug:string,path:string){
 if(!validNote(path))return null;
 const origin=await discoverSyncResource(kind,slug);
 const source=origin?.files.find(item=>item.path===path);
 if(!source)return null;
 const found=await source.read();
 return found&&found.length>0&&found.length<=maxFileBytes?found:null;
}
