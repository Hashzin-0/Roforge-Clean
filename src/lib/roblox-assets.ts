import {cache} from "react";
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {z} from "zod";
import type {AssetItem} from "./resource-catalog";

const revision="4e1a95797d6f7a207ec57c901d6961643252fec9";
export function skyUrl(path:string){
 if(!/^assets\/models\/[A-Za-z0-9_\/-]+\.glb$/.test(path))throw new Error("Caminho inválido");
 return "https://raw.githubusercontent.com/retrospec13/skyrally-public/"+revision+"/"+path;
}
const skyRow=z.tuple([z.string().regex(/^assets\/models\/[A-Za-z0-9_\/-]+\.glb$/),z.string().regex(/^[a-f0-9]{64}$/),z.number().int().positive().max(99000000)]);
const storeRow=z.tuple([z.number().int().positive().safe(),z.string().min(3).max(100),z.string().min(1),z.number().int().nonnegative(),z.number().int().min(0).max(100),z.number().int().positive()]);
export const loadRobloxAssets=cache(async():Promise<AssetItem[]>=>{
 const dir=join(process.cwd(),"assets","roblox");
 const sky=skyRow.array().parse(JSON.parse(await readFile(join(dir,"skyrally.json"),"utf8")));
 const files=(await readdir(dir)).filter(n=>/^store-[0-9]{3}\.json$/.test(n)).sort();
 const store=(await Promise.all(files.map(async n=>storeRow.array().max(1000).parse(JSON.parse(await readFile(join(dir,n),"utf8")))))).flat();
 const models:AssetItem[]=sky.map(([path,sha256,bytes])=>{
  const name=path.split("/").at(-1)!.replace(/\.glb$/,"").replace(/_/g," ");
  return {slug:"skyrally-"+sha256.slice(0,24),title:name,description:"Modelo 3D do projeto Roblox SkyRally. Importe o GLB no Studio e preserve os créditos.",
   categories:["3d","roblox"],origin:"external",author:"Waku Worldwide",license:"CC BY 4.0 — atribuição obrigatória",
   sourceUrl:"https://github.com/retrospec13/skyrally-public/blob/"+revision+"/"+path,
   tags:["Roblox","SkyRally","GLB"],format:"GLB",sizeBytes:bytes,previewKind:"none",availability:"available",
   remote:{provider:"skyrally",path,sha256,bytes}};
 });
 for(const [id,title,author,votes,percent,triangles] of store){
  models.push({slug:"roblox-store-"+id,title,description:"Referência de modelo do Roblox Creator Store, com "+triangles+" triângulos. "+(votes>0?votes+" votos positivos ("+percent+"% de aprovação na coleta). ":"Criador verificado pela plataforma, sem votos registrados na coleta. ")+"Sem autorização de redistribuição externa verificada.",
   categories:["3d","roblox"],origin:"external",author,license:"Roblox Creator Store — consulte os termos e o autor",
   sourceUrl:"https://create.roblox.com/store/asset/"+id,tags:["Roblox","Creator Store"],format:"Roblox Model",previewKind:"none",
   availability:"available",remote:{provider:"roblox-store",assetId:id}});
 }
 return models;
});
