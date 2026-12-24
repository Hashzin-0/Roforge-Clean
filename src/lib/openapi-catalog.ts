import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {parse} from "yaml";
import {apiEndpointCategory} from "./api-catalog-entries";
import type {CatalogItem} from "./catalog";

const versions=["v0","v0.5","v1","v2","v2.2","v2.5","v2.7","v3","v3.5"] as const;
const methods=["get","post","put","patch","delete"] as const;
type ApiMethod=typeof methods[number];
type Operation={summary?:string;description?:string;tags?:string[];operationId?:string};
type OpenApiDocument={servers?:Array<{url?:string}>;paths?:Record<string,Record<string,Operation|undefined>|undefined>};
function digest(value:string){
 let hash=2166136261;
 for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619);}
 return (hash>>>0).toString(36);
}
function apiSlug(version:string,method:ApiMethod,path:string){
 const readable=(version+"-"+method+"-"+path).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 return "openapi-"+readable+"-"+digest(version+":"+method+":"+path);
}
export async function loadOpenApiCatalogEntries(existing:CatalogItem[]):Promise<CatalogItem[]>{
 const knownEndpoints=new Set(existing.filter(item=>item.method&&item.endpoint).map(item=>item.method+" "+item.endpoint));
 const knownSlugs=new Set(existing.map(item=>item.slug));
 const entries:CatalogItem[]=[];
 for(const version of versions){
  const source=await readFile(join(process.cwd(),"docs","api",version+".yaml"),"utf8");
  const document=parse(source) as OpenApiDocument;
  const rawServer=(document.servers??[]).map(server=>server.url).find((url):url is string=>!!url)??("/api/"+version);
  const server=rawServer.endsWith("/")?rawServer.slice(0,-1):rawServer;
  for(const [path,pathItem] of Object.entries(document.paths??{})){
   for(const method of methods){
    const operation=pathItem?.[method];
    if(!operation)continue;
    const endpoint=server+(path.startsWith("/")?path:"/"+path);
    const key=method.toUpperCase()+" "+endpoint;
    if(knownEndpoints.has(key))continue;
    const slug=apiSlug(version,method,path);
    if(knownSlugs.has(slug))throw new Error("Slug OpenAPI duplicado: "+slug);
    const title=operation.summary?.trim()||method.toUpperCase()+" "+path;
    const description=operation.description?.trim()||operation.summary?.trim()||"Operação documentada no OpenAPI "+version+".";
    entries.push({
     slug,title,description,category:apiEndpointCategory(version,endpoint),author:"Roforge",origin:"own",kind:"api",
     tags:[version,method,...(operation.tags??[])],method:method.toUpperCase() as CatalogItem["method"],endpoint,
     availability:version==="v2.5"?"development":version==="v2.7"?"soon":"available",
     sourceUrl:"https://github.com/Hashzin-0/Roforge/blob/main/docs/api/"+version+".yaml",sourceLabel:"Ver contrato OpenAPI",
     content:"## Contrato OpenAPI\n\n**Método:** "+method.toUpperCase()+"\n\n**Rota:** "+endpoint+"\n\n"+description+"\n\nA seção de contrato desta página exibe os parâmetros, corpo e respostas declarados na especificação OpenAPI da versão "+version+"."
    });
    knownEndpoints.add(key);knownSlugs.add(slug);
   }
  }
 }
 return entries;
}
