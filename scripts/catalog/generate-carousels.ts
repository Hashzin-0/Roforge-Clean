import {prepareResourceRelations} from "../../src/lib/catalog-prepared-relations";
import {resourceUrl,type Resource} from "../../src/lib/community/resource-keys";
import {getDirectiveIndex} from "../../src/lib/directives";
import {getJailbreakIndex} from "../../src/lib/jailbreaks";
import {getStudioPluginCards} from "../../src/lib/studio-plugin-catalog";
import {mkdir,rename,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
import {getCatalogGroupingRecords,projectCatalogIndexRecord} from "../../src/lib/catalog";
import {getAssetGroupingRecords,getVaultGroupingRecords} from "../../src/lib/resource-catalog";
import {CATALOG_CAROUSEL_SNAPSHOT_VERSION,CAROUSEL_PAGE_SIZE,materializeCatalogCarousels} from "../../src/lib/catalog-carousel-groups";

import {catalogItemPreview,shelfAssetPreview} from "../../src/lib/catalog-shelf-projection";
import {CATALOG_SHELF_PAGE_SIZE,type ShelfPreview} from "../../src/lib/catalog-shelf-pagination";
import {CATALOG_LANDING_SNAPSHOT_VERSION,type BuiltLandingPage,type BuiltLandingPreview,type CatalogLandingSnapshot} from "../../src/lib/catalog-landing-snapshot";

function storePreview({downloadUrl,...preview}:ShelfPreview,availability=preview.availability):BuiltLandingPreview{
 return {...preview,availability,availableDownloadUrl:downloadUrl};
}

function window<T>(records:readonly T[],limit:number,project:(record:T)=>BuiltLandingPreview):BuiltLandingPage{
 return {items:records.slice(0,limit).map(project),total:records.length,nextOffset:records.length>limit?limit:null};
}

function groups<T>(
 rows:ReturnType<typeof materializeCatalogCarousels>["rows"],records:readonly T[],project:(record:T)=>BuiltLandingPreview,
):CatalogLandingSnapshot["groups"]["assets"]{
 return rows.filter(row=>row.positions.length>0).map(({id,title,positions})=>{
  const page=window(positions,CAROUSEL_PAGE_SIZE,i=>project(records[i]));
  return {id,title,page};
 });
}

async function writeSnapshot(dir:string,name:string,data:unknown){
 const output=join(dir,name+".json.gz");
 const temp=output+"."+process.pid+".tmp";
 const payload=gzipSync(JSON.stringify(data),{level:6});
 await writeFile(temp,payload);
 await rename(temp,output);
 return payload.length;
}

async function main(){
 // These loaders read only repository metadata. Never call releaseOverrides,
 // download handlers or remote provider APIs while generating these artifacts.
 const [assetMap,catalog,vaults,directives]=await Promise.all([
  getAssetGroupingRecords(),getCatalogGroupingRecords(),getVaultGroupingRecords(),getDirectiveIndex(),
 ]);
 const skills=catalog.filter(item=>item.kind==="skill");
 const assets=Array.from(assetMap.values());
 const membership={
  version:CATALOG_CAROUSEL_SNAPSHOT_VERSION,
  assets:materializeCatalogCarousels("assets",assets),
  skills:materializeCatalogCarousels("skills",skills),
 };
 const asAsset=(item:typeof assets[number])=>storePreview(shelfAssetPreview({...item,availability:"available"}),item.availability??"available");
 const asSkill=(item:typeof skills[number])=>storePreview(
  catalogItemPreview(projectCatalogIndexRecord(item,new Map([["catalog:skill:"+item.slug,"available"]]))),
  item.availability??"available"
 );
 const landing:CatalogLandingSnapshot={
  version:CATALOG_LANDING_SNAPSHOT_VERSION,
  flat:{assets:window(assets,CATALOG_SHELF_PAGE_SIZE,asAsset),skills:window(skills,CATALOG_SHELF_PAGE_SIZE,asSkill)},
  groups:{assets:groups(membership.assets.rows,assets,asAsset),skills:groups(membership.skills.rows,skills,asSkill)},
 };
 const dir=join(process.cwd(),".generated");
 await mkdir(dir,{recursive:true});
 const [indexBytes,landingBytes]=await Promise.all([
  writeSnapshot(dir,"catalog-carousels",membership),writeSnapshot(dir,"catalog-landing",landing),
 ]);
 const resources:Resource[]=[];
 const add=(kind:string,item:{slug:string;title:string;description:string;tags:string[];category:string;version?:string;author?:string})=>{
  const key="catalog:"+kind+":"+item.slug;
  resources.push({key,title:item.title,description:item.description,kind,tags:item.tags,category:item.category,
   owner_id:null,url:resourceUrl(key),version:item.version,author:item.author});
 };
 for(const item of catalog)if((item.availability??"available")==="available")add(item.kind,item);
 for(const item of assets)if((item.availability??"available")==="available"){
  resources.push({key:"catalog:asset:"+item.slug,title:item.title,description:item.description,kind:"asset",tags:item.tags,
   category:item.categories.join(", "),owner_id:null,url:"/catalogo/assets/"+item.categories[0]+"/"+encodeURIComponent(item.slug),author:item.author});
 }
 for(const item of vaults)if(item.availability==="available")add("vault",{...item,category:"Vault"});
 for(const item of directives)add("diretriz",{...item,category:item.scope});
 for(const item of getJailbreakIndex())add("jailbreak",item);
 for(const item of getStudioPluginCards())add("plugin",item);
 const related=prepareResourceRelations(resources);
 let relatedBytes=await writeSnapshot(dir,"catalog-relations-index",related.index);
 for(const [i,bucket] of related.buckets.entries())relatedBytes+=await writeSnapshot(dir,"catalog-relations-"+i,bucket);
 console.log(`Prepared related resources: ${resources.length} entries across ${related.buckets.length} buckets (${relatedBytes} bytes).`);
 console.log(`Prepared catalogue shelves: ${assets.length} Assets, ${skills.length} Skills (${indexBytes} index bytes, ${landingBytes} landing bytes)`);
}

main().catch(error=>{console.error(error);process.exitCode=1;});
