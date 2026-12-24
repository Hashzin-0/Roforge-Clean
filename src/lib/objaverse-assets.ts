import {cache} from "react";
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {z} from "zod";
import type {AssetItem} from "./resource-catalog";

const uidSchema=z.string().regex(/^[a-f0-9]{32}$/);
const rowSchema=z.tuple([uidSchema,z.string().min(1).max(140),z.string().min(1).max(100),
 z.enum(["by","cc0"]),z.string().regex(/^glbs\/000-[0-9]{3}\/[a-f0-9]{32}\.glb$/),
 z.string().min(1),z.number().int().nonnegative(),z.number().int().nonnegative(),
 z.number().int().positive(),z.string().regex(/^https:\/\/media\.sketchfab\.com\/[A-Za-z0-9/_.-]+$/).nullable()]);
export function sketchfabDownloadInfo(remote:Extract<NonNullable<AssetItem["remote"]>,{provider:"sketchfab"}>){
 if(!uidSchema.safeParse(remote.uid).success || !/^glbs\/000-[0-9]{3}\/[a-f0-9]{32}\.glb$/.test(remote.path) || !remote.path.endsWith("/"+remote.uid+".glb"))throw new Error("Referência inválida");
 return {
  sourceUrl:"https://sketchfab.com/3d-models/"+remote.uid,
  originalDownload:{url:"https://api.sketchfab.com/v3/models/"+remote.uid+"/download",method:"GET",
   authentication:"Authorization: Token <SKETCHFAB_API_TOKEN> (ou OAuth Bearer autorizado pelo Sketchfab)",
   instructions:"Consulte o endpoint com sua credencial Sketchfab. Baixe o arquivo pela URL temporária retornada em glb, gltf ou usdz, conforme disponível. Nunca envie a credencial ao Roforge."},
  mirrorDownload:{url:"https://huggingface.co/datasets/allenai/objaverse/resolve/d77892b9b88fbd7967754d6f022fe8fe2bec15a9/"+remote.path,format:"GLB",
   note:"Cópia convertida pelo Objaverse; o download original pode diferir."}
 };
}
export const loadObjaverseAssets=cache(async():Promise<AssetItem[]>=>{
 const dir=join(process.cwd(),"assets","objaverse");
 const files=(await readdir(dir)).filter(name=>/^[0-9]{3}\.json$/.test(name)).sort();
 const shards=await Promise.all(files.map(async name=>rowSchema.array().max(200).parse(JSON.parse(await readFile(join(dir,name),"utf8")))));
 return shards.flat().map(([uid,title,author,license,path,category,likes,views,faces,thumb])=>{
  const remote={provider:"sketchfab" as const,uid,path};
  const info=sketchfabDownloadInfo(remote);
  return {slug:"sketchfab-"+uid,title,description:"Modelo 3D de "+category.replace(/_/g," ")+
   ". Objaverse/Sketchfab registra "+faces+" faces, "+likes+" curtidas e "+views+" visualizações na coleta.",
   categories:["3d"],origin:"external",author,license:license==="by"?"CC BY 4.0 — atribuição obrigatória":"CC0 1.0",
   sourceUrl:info.sourceUrl,tags:["Sketchfab","Objaverse",category],format:"GLB",previewKind:"none",
   ...(thumb?{remotePreviewUrl:thumb}:{}),remote,availability:"available"} satisfies AssetItem;
 });
});
