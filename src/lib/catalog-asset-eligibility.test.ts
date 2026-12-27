import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {isCatalogueAsset} from "./catalog-asset-eligibility";
const base={slug:"recurso",title:"Recurso",description:"Recurso para Roblox Studio.",tags:[],format:"PNG"};
describe("eligibilidade de assets por função, não pela extensão",()=>{
 it("ignora referências, renders de vitrine, capturas, fotos genéricas e pinturas digitalizadas",()=>{
  for(const item of [
   {...base,slug:"showcase-build-blue-roof-inn",format:"WEBP"},
   {...base,description:"Imagem de referência de uma construção."},
   {...base,format:"JPG",tags:["Fundo fotográfico"]},
   {...base,format:"PNG",tags:["pintura-manual"]},
   {...base,format:"WebP",description:"Screenshot of the finished interface"},
  ])expect(isCatalogueAsset(item)).toBe(false);
 });
 it("conserva formatos raster reutilizáveis, pacotes e modelos com foto de prévia",()=>{
  for(const item of [
   {...base,format:"WebP",tags:["spritesheet","pixel-art"]},
   {...base,format:"SVG",tags:["ícone"]},
   {...base,format:"JPEG",tags:["PBR","textura","albedo"]},
   {...base,format:"PNG",description:"Sprite para criar um ponto arquitetônico de referência."},
   {...base,format:"PNG / ZIP",tags:["ícones"]},
   {...base,format:"GLB",tags:["referência visual"]},
  ])expect(isCatalogueAsset(item)).toBe(true);
 });
 it("aplica o recorte no inventário atual sem excluir pacotes e sprites reais",()=>{
  const assets=JSON.parse(readFileSync("assets/catalog.json","utf8")) as Array<typeof base>;
  const maps=new Map(assets.map(item=>[item.slug,item]));
  for(const slug of ["showcase-build-blue-roof-inn","showcase-ui-christmas-shop","usgs-fundo-geiser-aereo","lambert-fundo-floresta"])
   expect(isCatalogueAsset(maps.get(slug)!)).toBe(false);
  for(const slug of ["kenney-city-builder-2d","openpixel-fundo-caverna","nikoichu-colmeia","khronos-fox-animated-glb"])
   expect(isCatalogueAsset(maps.get(slug)!)).toBe(true);
 });
});

it("oculta o render do índice, da busca e dos endpoints públicos de assets",async()=>{
 const {getAssetEntry,getAssetGroupingRecords,searchReferenceAssets}=await import("./resource-catalog");
 const {assetDetail,assetDownload}=await import("./server/catalog-domain-api");
 const {NextRequest}=await import("next/server");
 const slug="showcase-build-blue-roof-inn";
 expect((await getAssetGroupingRecords()).has(slug)).toBe(false);
 expect(await getAssetEntry(slug)).toBeNull();
 expect((await searchReferenceAssets("Blue Roof Inn",0,false)).items.some(x=>x.href.includes(slug))).toBe(false);
 const direct=new NextRequest("https://example.test/api/v3.5/assets/"+slug);
 expect((await assetDetail(direct,slug)).status).toBe(404);
 expect((await assetDownload(direct,slug)).status).toBe(404);
},30000);
