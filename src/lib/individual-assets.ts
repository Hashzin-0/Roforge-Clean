import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import type {AssetItem,AssetCategory} from "./resource-catalog";

type Row=[string,string,AssetCategory,string,string,string,string,string,number,number,number,0|8,string];
const directory=join(process.cwd(),"assets","individual");

export async function* individualAssets():AsyncGenerator<AssetItem[]>{
 type Member=Extract<AssetItem["remote"],{provider:"member"}>;
 const deps=JSON.parse(gunzipSync(await readFile(join(directory,"textures.json.gz"))).toString()) as Record<string,Member["textures"]>;
 const shards=JSON.parse(await readFile(join(directory,"index.json"),"utf8")) as [string,number,string][];
 for(const [name,count,hash] of shards){
  if(!/^[a-z0-9-]+\.json\.gz$/.test(name))throw Error("Índice inválido");
  const data=await readFile(join(directory,name));
  if(createHash("sha256").update(data).digest("hex")!==hash)throw Error("Índice corrompido: "+name);
  const rows=JSON.parse(gunzipSync(data,{maxOutputLength:32000000}).toString()) as Row[];
  if(rows.length!==count)throw Error("Índice incompleto");
  yield rows.map(([digest,title,category,ext,author,license,sourceUrl,path,offset,compressed,bytes,method,pack]):AssetItem=>{
   const sha256=Buffer.from(digest,"base64").toString("hex");
   const slug=ext+"-"+sha256.slice(0,24);
   const textures=deps[sha256];
   const sizeBytes=textures?bytes+22+76+2*Buffer.byteLength("model.glb")+textures.reduce((n,t)=>n+76+2*Buffer.byteLength(t.name)+t.bytes,0):bytes;
   const previewKind=ext==="glb"?"model":ext==="svg"||ext==="png"?"image":category==="sfx"?"audio":"none";
   const categories:AssetCategory[]=category==="icons"?["icons","ui","2d"]:category==="banners"?["banners","2d"]:[category];
   return {slug,title:title.slice(0,140)||slug,author,license,sourceUrl,categories,origin:"external",
    description:((textures?"GLB com texturas. Extraia o ZIP antes de importar no Studio. ":"")+pack+" · "+ext.toUpperCase()+" · "+author).slice(0,600),tags:[category,ext,pack],
    availability:"available",format:textures?"ZIP":ext.toUpperCase(),sizeBytes,previewKind,
    previewUrl:previewKind==="none"?undefined:"/api/v3.5/assets/"+slug+"/download?preview=1",
    remote:{provider:"member",path,offset,compressed,method,bytes,sha256,textures}};
  });
 }
}
