"use server";
import {z} from "zod";
import {getCatalogIndex,getRoforgeApiEndpoints} from "@/lib/catalog";
import {getDirectiveIndex} from "@/lib/directives";
import {getJailbreakIndex} from "@/lib/jailbreaks";
import {getVaultIndex,getAssetNeighbors} from "@/lib/resource-catalog";

const input=z.object({kind:z.enum(["skill","agent","mcp","api","diretriz","vault","asset","jailbreak"]),slug:z.string().min(1).max(200)}).strict();
export async function loadCatalogNeighbors(raw:unknown):Promise<string[]>{
 const {kind,slug}=input.parse(raw);
 if(kind==="asset")return getAssetNeighbors(slug);
 let records=kind==="diretriz"?await getDirectiveIndex():kind==="vault"?await getVaultIndex():kind==="jailbreak"?getJailbreakIndex():await getCatalogIndex(kind);
 if(kind==="api"&&!records.some(item=>item.slug===slug))records=await getRoforgeApiEndpoints();
 const index=records.findIndex(item=>item.slug===slug);
 if(index<0)return [];
 return records.slice(Math.max(0,index-1),index+2).map(item=>"/catalogo/"+kind+"/"+encodeURIComponent(item.slug));
}
