import {Buffer} from "node:buffer";
import {deflateSync,inflateSync} from "node:zlib";
import {cache} from "react";
import {unstable_cache} from "next/cache";
import {lstat,readFile} from "node:fs/promises";
import {z} from "zod";
import {basename,extname,join} from "node:path";
import {createZipArchive} from "./zip-archive";
import {getLiveVaults,type VaultItem} from "./resource-catalog";
import {getLocalVaultNotes,isDoomTextSource,isPlainVaultPath,mountPath,readDoomMountedEntry,readDoomMountedNote,readLocalVaultNote,splitDoomMountPath,vaultFileSchema} from "./doom-mounted-vaults";
import type {VaultFileInfo} from "@/components/catalog/vault-file-browser";

/** Keep generated ZIP responses below Vercel Functions' 4.5 MB response ceiling. */
export const MAX_VAULT_ZIP_BYTES=4_000_000;
export const MAX_VAULT_ZIP_RESPONSE_BYTES=4_400_000;
const mediaTypes:Record<string,string>={".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".gif":"image/gif",".md":"text/plain",".txt":"text/plain",".json":"text/plain",".lua":"text/plain",".luau":"text/plain",".css":"text/plain",".yml":"text/plain",".yaml":"text/plain",".py":"text/plain",".ts":"text/plain",".tsx":"text/plain",".js":"text/plain",".mjs":"text/plain",".sh":"text/plain",".toml":"text/plain",".csv":"text/plain",".tsv":"text/plain",".mp3":"audio/mpeg",".mp4":"video/mp4",".zip":"application/zip",".rbxl":"application/octet-stream",".blend":"application/octet-stream",".blend1":"application/octet-stream",".fbx":"application/octet-stream",".glb":"model/gltf-binary",".gltf":"model/gltf+json",".obj":"text/plain",".mtl":"text/plain",".wav":"audio/wav",".ogg":"audio/ogg",".flac":"audio/flac",".mov":"video/quicktime",".webm":"video/webm",".pdf":"application/pdf",".ttf":"font/ttf",".otf":"font/otf",".psd":"application/octet-stream",".kra":"application/octet-stream",".ase":"application/octet-stream",".aseprite":"application/octet-stream",".svg":"image/svg+xml"};
export function vaultMediaType(path:string){return mediaTypes[extname(path).toLowerCase()]??"application/octet-stream";}
const localSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
async function vaultStorage(slug:string,live?:VaultItem[]){
 if(!localSlug.test(slug)||slug.length>90)return null;
 const entry=(live??await getLiveVaults()).find(item=>item.slug===slug);
 if(entry?.redistribution!=="permitted")return null;
 if(entry.delivery!=="local-markdown-v1"||entry.availability!=="available")return null;
 const base=join(process.cwd(),"vaults",slug);
 return {root:join(base,"content"),index:join(base,"index.json"),localMarkdown:true,availability:entry.availability,count:entry.itemCount};
}
// Next.js Data Cache can survive redeploys; namespace each manifest by the deployed
// Git commit to avoid serving stale files after a new deploy. Runtime release events
// still invalidate by tag, without any timer.
const vaultDeploymentVersion=process.env.VERCEL_GIT_COMMIT_SHA??process.env.GITHUB_SHA??"local";
// Compress the Doom manifest (~3.6 MB source) below the 2 MB Data Cache entry cap.
const cachedVaultManifest=unstable_cache(async(slug:string):Promise<string|null>=>{
 const storage=await vaultStorage(slug);
 if(!storage)return null;
 const list=storage.localMarkdown?await getLocalVaultNotes(slug,storage.count):
  z.array(vaultFileSchema).parse(JSON.parse(await readFile(storage.index,"utf8")));
 return deflateSync(Buffer.from(JSON.stringify(list))).toString("base64");
},["vault-manifest-v3-compressed",vaultDeploymentVersion],{revalidate:false,tags:["catalogo","catalogo:vault-files"]});
export const getVantaFiles=cache(async(slug:string):Promise<VaultFileInfo[]>=>{
 const compressed=await cachedVaultManifest(slug);
 if(!compressed)return [];
 const decoded=JSON.parse(inflateSync(Buffer.from(compressed,"base64")).toString("utf8")) as unknown;
 const base=z.array(vaultFileSchema).parse(decoded);
 if(slug!=="doom")return base;
 const entries=(await getLiveVaults()).filter(isDoomTextSource);
 const mounted:VaultFileInfo[]=[];
 const known=new Set(base.map(x=>x.path));
 for(const entry of entries){
  const notes=await getLocalVaultNotes(entry.slug,entry.itemCount);
  const files=await Promise.all(notes.map(async(file)=>{
   const data=await readDoomMountedEntry(entry.slug,file,notes);
   if(!data)throw new Error("Nota licenciada ausente: "+entry.slug+"/"+file.path);
   return vaultFileSchema.parse({path:mountPath(entry.slug,file.path),kind:"text",size:data.length});
  }));
  for(const file of files){if(known.has(file.path))throw new Error("Caminho duplicado no Doom: "+file.path);known.add(file.path);mounted.push(file);}
 }
 return [...base,...mounted];
});
export function vaultFileUrl(slug:string,path:string){
 return "/catalogo/vault/"+encodeURIComponent(slug)+"/arquivo/"+path.split("/").map(encodeURIComponent).join("/");
}
export function vaultRawFileUrl(sourceUrl:string,path:string,ref=process.env.VERCEL_GIT_COMMIT_REF||"main"){
 try{
  const source=new URL(sourceUrl),segments=source.pathname.split("/").filter(Boolean),tree=segments.indexOf("tree");
  if(source.hostname!=="github.com"||tree<2||segments[tree+1]==null)return null;
  const repo=segments.slice(0,tree).map(decodeURIComponent).join("/");
  const root=segments.slice(tree+2).map(decodeURIComponent);
  const branch=ref.split("/").filter(Boolean).map(encodeURIComponent).join("/");
  const file=path.split("/").map(encodeURIComponent).join("/");
  return "https://github.com/"+repo+"/raw/refs/heads/"+branch+"/"+[...root.map(encodeURIComponent),file].join("/");
 }catch{return null;}
}
type VaultStorage=NonNullable<Awaited<ReturnType<typeof vaultStorage>>>;
type ResolveVaultFile=(path:string)=>Promise<VaultFileInfo|undefined>;
async function readIndexedVaultFile(slug:string,path:string,storage:VaultStorage,live:VaultItem[],resolveFile:ResolveVaultFile):Promise<Buffer|null>{
 if(storage.availability!=="available"||(storage.localMarkdown&&!isPlainVaultPath(path)))return null;
 if(slug==="doom"){
  const selected=splitDoomMountPath(path);
  if(selected){
   const source=live.find(item=>item.slug===selected.slug);
   if(!source||!isDoomTextSource(source))return null;
   return readDoomMountedNote(selected.slug,selected.path,source.itemCount);
  }
 }
 const allowedDotParts=new Set(slug==="doom"?[".obsidian",".plugins",".claude-plugin",".agent",".agents",".cursor",".codex-plugin",".devin",".git-metadata"]:[".obsidian"]);
 if(path.length>600||path.startsWith("/")||path.includes("\\")||path.split("/").some(s=>!s||s==="."||s===".."||(s.startsWith(".")&&!allowedDotParts.has(s))))return null;
 const f=await resolveFile(path);
 if(!f)return null;
 if(storage.localMarkdown)return readLocalVaultNote(slug,path,f.size);
 const absolute=join(storage.root,...path.split("/"));
 const info=await lstat(absolute);if(!info.isFile()||info.isSymbolicLink())return null;
 const content=await readFile(absolute);
 if(content.length!==f.size){
  if(f.kind!=="text"||Buffer.byteLength(content.toString("utf8").replace(/\r\n/g,"\n"),"utf8")!==f.size)return null;
 }
 return content;
}
export async function readVantaFile(slug:string,path:string):Promise<Buffer|null>{
 const live=await getLiveVaults(),storage=await vaultStorage(slug,live);
 if(!storage)return null;
 return readIndexedVaultFile(slug,path,storage,live,async key=>(await getVantaFiles(slug)).find(x=>x.path===key));
}
export type VaultArchivePart={number:number;fileCount:number;size:number;integrated?:true};
/** Partes determinísticas independentes de build, limitadas para resposta serverless. */
function vaultFileFitsZip(file:VaultFileInfo,slug:string){
 const path=Buffer.byteLength(slug+"/"+file.path,"utf8");
 const overhead=76+path*2+22;
 return file.size<=MAX_VAULT_ZIP_BYTES&&file.size+overhead<=MAX_VAULT_ZIP_RESPONSE_BYTES;
}
function planVaultArchive(slug:string,packable:VaultFileInfo[]):VaultArchivePart[]{
 const parts:VaultArchivePart[]=[];
 let size=0,count=0;
 let responseSize=22;
 let mounted=false;
 const flush=()=>{if(count)parts.push({number:parts.length+1,fileCount:count,size,...(mounted?{integrated:true as const}:{})});};
 for(const file of packable){
  const entersIntegrated=slug==="doom"&&!mounted&&splitDoomMountPath(file.path)!==null;
  const pathBytes=Buffer.byteLength(slug+"/"+file.path,"utf8"),overhead=76+pathBytes*2;
  if(entersIntegrated||count>=200||size+file.size>MAX_VAULT_ZIP_BYTES||responseSize+file.size+overhead>MAX_VAULT_ZIP_RESPONSE_BYTES){
   flush();
   size=0;count=0;responseSize=22;
  }
  if(entersIntegrated)mounted=true;
  size+=file.size;count++;responseSize+=file.size+overhead;
 }
 flush();
 return parts;
}
export const getVantaArchiveParts=cache(async(slug:string):Promise<VaultArchivePart[]>=>
 planVaultArchive(slug,(await getVantaFiles(slug)).filter(file=>vaultFileFitsZip(file,slug)))
);
export const getVantaArchiveOmissions=cache(async(slug:string):Promise<VaultFileInfo[]>=>
 (await getVantaFiles(slug)).filter(file=>!vaultFileFitsZip(file,slug))
);
export async function archiveVantaFiles(slug:string,partNumber=1):Promise<Buffer|null>{
 if(!Number.isInteger(partNumber)||partNumber<1)return null;
 const live=await getLiveVaults(),storage=await vaultStorage(slug,live);
 if(storage?.availability!=="available")return null;
 const files=(await getVantaFiles(slug)).filter(file=>vaultFileFitsZip(file,slug));
 const parts=planVaultArchive(slug,files);
 if(partNumber>parts.length)return null;
 let start=0;
 for(let i=0;i<partNumber-1;i++)start+=parts[i].fileCount;
 const current=files.slice(start,start+parts[partNumber-1].fileCount);
 const entries=[];
 for(const file of current){
  const content=await readIndexedVaultFile(slug,file.path,storage,live,async()=>file);if(!content)return null;
  entries.push({path:slug+"/"+file.path,content});
 }
 const archive=createZipArchive(entries,MAX_VAULT_ZIP_BYTES);
 if(archive.length>MAX_VAULT_ZIP_RESPONSE_BYTES)throw new Error("Pacote ZIP excede o limite de resposta.");
 return archive;
}
export function resolveVaultWikilinks(markdown:string,slug:string,files:VaultFileInfo[]):string{
 return markdown.replace(/(!?)\[\[([^\]]+)\]\]/g,(whole:string,embed:string,reference:string)=>{
  const [name,label]=reference.split("|");const lookup=name.split("#")[0].trim().replace(/\\/g,"/");
  const file=files.find(item=>item.path===lookup)||files.find(item=>item.path===lookup+".md")||
   files.find(item=>basename(item.path).toLocaleLowerCase("pt-BR")===basename(lookup).toLocaleLowerCase("pt-BR"))||
   files.find(item=>basename(item.path).toLocaleLowerCase("pt-BR")===(basename(lookup)+".md").toLocaleLowerCase("pt-BR"));
  if(!file)return label||name;
  const text=(embed?"Abrir mídia: ":"")+(label||basename(file.path));
  return "["+text+"]("+vaultFileUrl(slug,file.path)+")";
 });
}
