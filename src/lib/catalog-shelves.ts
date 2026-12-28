import {catalogTabHref} from "@/lib/catalog-tabs";
import {catalogItemPreview,shelfAssetPreview} from "./catalog-shelf-projection";
import {indexCatalogCarousels,readIndexedCarousels,hydrateCatalogCarousels,CATALOG_CAROUSEL_SNAPSHOT_VERSION,type CarouselOptions,type GroupedShelfKind,type CatalogCarousel} from "./catalog-carousel-groups";
import {getCatalogGroupingRecords,getCatalogIndex,projectCatalogIndexRecord} from "./catalog";
import {getDirectiveIndex} from "./directives";
import {getJailbreakIndex} from "./jailbreaks";
import {getAssetGroupingRecords,getAssetIndexPage,getVaultIndex} from "./resource-catalog";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {gunzipSync} from "node:zlib";
import {CATALOG_LANDING_SNAPSHOT_VERSION,releaseBuiltLandingPage,type CatalogLandingSnapshot} from "./catalog-landing-snapshot";
import {releaseOverrides} from "./server/resource-lifecycle";
import {CATALOG_SHELF_PAGE_SIZE,sliceCatalogShelf,type CatalogShelfKind} from "./catalog-shelf-pagination";

export const catalogShelfInfo:Record<CatalogShelfKind,{title:string;description:string;href:string}> = {
  skills:{title:"Skills",description:"Fluxos de desenvolvimento e engenharia Roblox.",href:catalogTabHref("skills")},
  agents:{title:"Agents",description:"Agentes especializados para diferentes trabalhos.",href:catalogTabHref("agents")},
  mcps:{title:"MCPs",description:"Ferramentas integradas pelo Model Context Protocol.",href:catalogTabHref("mcps")},
  apis:{title:"APIs",description:"Contratos e referências para integrações.",href:catalogTabHref("apis")},
  directives:{title:"Diretrizes",description:"Instruções gerais e de projetos.",href:catalogTabHref("directives")},
  vaults:{title:"Vaults",description:"Acervos de conhecimento e arquivos com procedência.",href:catalogTabHref("vaults")},
  assets:{title:"Assets",description:"Recursos 2D, 3D e mídia para experiências Roblox.",href:catalogTabHref("assets")},
  jailbreaks:{title:"Jailbreaks",description:"Pesquisa sobre ameaças, testes e defesas.",href:catalogTabHref("jailbreaks")}
};

// Static rows are built once per warm server process. Release decisions and previews
// are deliberately excluded from the cache. A failed load is retryable.
function once<T>(load:()=>Promise<T>){
 let pending:Promise<T>|undefined;
 return ()=>pending??=(load().catch(error=>{pending=undefined;throw error;}));
}
const builtLanding=once(async()=>{
 if(process.env.NODE_ENV!=="production")return;
 try{
  const data=JSON.parse(gunzipSync(await readFile(join(process.cwd(),".generated","catalog-landing.json.gz"))).toString()) as CatalogLandingSnapshot;
  if(data?.version===CATALOG_LANDING_SNAPSHOT_VERSION&&Array.isArray(data?.groups?.assets)&&Array.isArray(data?.groups?.skills)&&data.flat?.assets&&data.flat?.skills)return data;
 }catch{
  // Local and legacy deployments still work without a build artifact.
 }
});
const builtRows=once(async()=>{
 if(process.env.NODE_ENV!=="production")return;
 try{
  const data=JSON.parse(gunzipSync(await readFile(join(process.cwd(),".generated","catalog-carousels.json.gz"))).toString());
  if(data?.version===CATALOG_CAROUSEL_SNAPSHOT_VERSION)return data as Partial<Record<GroupedShelfKind,unknown>>;
 }catch{
  // Development, standalone tests and legacy artifacts can lack a snapshot.
 }
});
const assetCarousels=once(async()=>{
 const [records,prepared]=await Promise.all([getAssetGroupingRecords(),builtRows()]);
 return hydrateCatalogCarousels("assets",prepared?.assets,records)
  ??indexCatalogCarousels("assets",records.values());
});
const skillCarousels=once(async()=>{
 const [records,prepared]=await Promise.all([getCatalogGroupingRecords("skill"),builtRows()]);
 return hydrateCatalogCarousels("skills",prepared?.skills,new Map(records.map(item=>[item.slug,item])))
  ??indexCatalogCarousels("skills",records);
});

async function readCatalogCarousels(
 kind:GroupedShelfKind,overrides:Awaited<ReturnType<typeof releaseOverrides>>,options?:CarouselOptions,
):Promise<CatalogCarousel[]>{
 return kind==="assets"
  ? readIndexedCarousels(await assetCarousels(),item=>{
    const availability=overrides.get("catalog:asset:"+item.slug)??item.availability;
    return shelfAssetPreview({...item,availability});
   },options)
  : readIndexedCarousels(await skillCarousels(),item=>catalogItemPreview(projectCatalogIndexRecord(item,overrides)),options);
}

export async function getCatalogCarousels(kind:GroupedShelfKind,options:CarouselOptions){
 return readCatalogCarousels(kind,await releaseOverrides(),options);
}

export async function getInitialCatalogCarousels():Promise<Record<GroupedShelfKind,CatalogCarousel[]>>{
 const [overrides,landing]=await Promise.all([releaseOverrides(),builtLanding()]);
 if(landing){
  return {
   assets:landing.groups.assets.map(row=>({...row,page:releaseBuiltLandingPage(row.page,overrides)})),
   skills:landing.groups.skills.map(row=>({...row,page:releaseBuiltLandingPage(row.page,overrides)})),
  };
 }
 const [assets,skills]=await Promise.all([
  readCatalogCarousels("assets",overrides),readCatalogCarousels("skills",overrides),
 ]);
 return {assets,skills};
}

export async function getCatalogShelfPage(kind:CatalogShelfKind,offset:number) {
  if(offset===0&&(kind==="assets"||kind==="skills")){
    const landing=await builtLanding();
    if(landing)return releaseBuiltLandingPage(landing.flat[kind],await releaseOverrides());
  }
  switch(kind) {
    case "skills":
    case "agents":
    case "mcps":
    case "apis": {
      const type = {skills:"skill",agents:"agent",mcps:"mcp",apis:"api"} as const;
      const records = await getCatalogIndex(type[kind]);
      return sliceCatalogShelf(records,offset,catalogItemPreview);
    }
    case "directives":
      return sliceCatalogShelf(await getDirectiveIndex(),offset,x=>({href:"/catalogo/diretriz/"+encodeURIComponent(x.slug),title:x.title,description:x.description,category:x.scope,origin:x.origin,author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:"available",sourceUrl:x.sourceUrl,resourceKey:"catalog:diretriz:"+x.slug,downloadUrl:"/api/v3/catalog/diretriz/"+encodeURIComponent(x.slug)+"/file"}));
    case "vaults":
      return sliceCatalogShelf(await getVaultIndex(),offset,x=>({href:"/catalogo/vault/"+encodeURIComponent(x.slug),title:x.title,description:x.description,category:x.version,origin:x.origin,author:x.author,authorUrl:x.authorUrl,tags:x.tags,availability:x.availability??"available",sourceUrl:x.sourceUrl,resourceKey:"catalog:vault:"+x.slug,downloadUrl:x.availability==="available"&&x.redistribution==="permitted"&&(x.delivery==="local-markdown-v1"||["doom","vanta-v2-5"].includes(x.slug))?"/api/v3/vaults/"+encodeURIComponent(x.slug)+"/archive":undefined}));
    case "assets": {
      const {items,total}=await getAssetIndexPage(offset,CATALOG_SHELF_PAGE_SIZE);
      if(offset>total)throw new RangeError("Offset inválido");
      const page=sliceCatalogShelf(items,0,shelfAssetPreview);
      const end=offset+items.length;
      return {...page,total,nextOffset:end<total?end:null};
    }
    case "jailbreaks":
      return sliceCatalogShelf(getJailbreakIndex(),offset,x=>({href:"/catalogo/jailbreak/"+encodeURIComponent(x.slug),title:x.title,description:x.description,category:x.category,origin:x.origin,author:x.author,tags:x.tags,sourceUrl:x.sourceUrl,resourceKey:"catalog:jailbreak:"+x.slug,availability:"available"}));
  }
}
