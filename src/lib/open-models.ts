import {cache} from "react";
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {z} from "zod";
import type {AssetItem} from "./resource-catalog";

const papyRevision="77343cac874f06b73d16ad0063339df7c9ca254c";
const polygonalRevision="56db2d4088512531a070d0bf3eb9d284d077528d";
const kayquerAgroRevision="31b3318ebd16f9818c170d263b7489b6a4fab30e";
export type OpenModelSource={provider:"open-library";source:"papy"|"mint"|"polygonal"|"kayquer-agro";path:string;id:string;bytes:number};
export function openModelUrl(remote:OpenModelSource){
 if(remote.source==="mint"&&/^[a-f0-9]{64}$/.test(remote.path)&&remote.path===remote.id)
  return "https://cdn.mint.gg/owned-artifacts/"+remote.path;
 if(remote.source==="papy"&&/^[a-f0-9]{40}$/.test(remote.id)&&/^packs\/[A-Za-z0-9_-]+\/models\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.glb$/.test(remote.path))
  return "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/"+papyRevision+"/"+remote.path;
 if(remote.source==="polygonal"&&/^[a-f0-9]{64}$/.test(remote.id)&&/^projects\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.glb$/.test(remote.path)&&Number.isSafeInteger(remote.bytes)&&remote.bytes>=20&&remote.bytes<=4000000)
  return "https://raw.githubusercontent.com/ToxSam/cc0-models-Polygonal-Mind/"+polygonalRevision+"/"+remote.path;
 if(remote.source==="kayquer-agro"&&/^[a-f0-9]{64}$/.test(remote.id)&&/^models\/[a-z0-9_]+\.glb$/.test(remote.path)&&Number.isSafeInteger(remote.bytes)&&remote.bytes>=20&&remote.bytes<=4000000)
  return "https://raw.githubusercontent.com/kayquer/agribusiness-agriculture-3d-props/"+kayquerAgroRevision+"/"+remote.path;
 throw new Error("Origem inválida");
}
const https=z.string().url().refine(s=>s.startsWith("https://"));
const row=z.tuple([z.enum(["papy","mint","polygonal"]),z.string().min(1).max(300),z.string().min(1).max(140),
 z.string().min(1).max(100),z.string().min(1).max(100),z.number().int().positive().max(20000000),
 z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/),https,https]);
export const loadOpenModels=cache(async():Promise<AssetItem[]>=>{
 const dir=join(process.cwd(),"assets","open-models");
 const files=(await readdir(dir)).filter(n=>/^[0-9]{3}\.json$/.test(n)).sort();
 const rows=(await Promise.all(files.map(async n=>row.array().max(500).parse(JSON.parse(await readFile(join(dir,n),"utf8")))))).flat();
 const seen=new Set<string>();
 return rows.map(([source,path,title,author,pack,bytes,id,sourceUrl,authorUrl])=>{
  const remote:OpenModelSource={provider:"open-library",source,path,id,bytes};
  openModelUrl(remote);
  const slug="open-"+source+"-"+id;
  if(seen.has(slug))throw new Error("Modelo duplicado: "+slug);
  seen.add(slug);
  return {slug,title,description:"Modelo GLB da coleção "+pack+", selecionado para importação 3D no Roblox Studio. A escala e os materiais podem exigir ajustes.",
   categories:["3d","roblox"],origin:"external",author,authorUrl,license:"CC0 1.0 — domínio público",
   sourceUrl,tags:["Roblox","GLB","CC0",pack,source==="mint"?"Mint":source==="polygonal"?"Polygonal Mind":"CC0 Public Domain Models"],
   format:"GLB",sizeBytes:bytes,previewKind:"none",availability:"available",remote} satisfies AssetItem;
 });
});
