import {describe,it,expect} from "vitest";
import {loadObjaverseAssets,sketchfabDownloadInfo} from "./objaverse-assets";
import {assetDownloadInfo} from "./asset-download-info";
import {assetSchema} from "./resource-catalog";
import {readFileSync} from "node:fs";
import {join} from "node:path";

describe("Catálogo externo de modelos",()=>{
 it("mantém mais de dez mil modelos únicos com licença e origem",async()=>{
  const items=await loadObjaverseAssets();
  expect(items.length).toBeGreaterThanOrEqual(10000);
  expect(items.length).toBeLessThanOrEqual(50000);
  expect(new Set(items.map(x=>x.slug)).size).toBe(items.length);
  for(const item of items){
   expect(assetSchema.safeParse(item).success).toBe(true);
   expect(item.remote?.provider).toBe("sketchfab");
   if(item.remote?.provider==="sketchfab"){
    const info=sketchfabDownloadInfo(item.remote);
    expect(info.mirrorDownload.url).toMatch(/^https:\/\/huggingface\.co\/datasets\/allenai\/objaverse\/resolve\//);
    expect(info.originalDownload.url).toContain("/"+item.remote.uid+"/download");
   }
  }
 },30000);
 it("rejeita caminhos fora do modelo",()=>{
  expect(()=>sketchfabDownloadInfo({provider:"sketchfab",uid:"a".repeat(32),path:"../secret"})).toThrow();
 });
 it("valida a amostra pública Kim e preserva hashes e links",()=>{
  const rows:unknown=JSON.parse(readFileSync(join(process.cwd(),"assets/kim-library.json"),"utf8"));
  const items=assetSchema.array().parse(rows);
  expect(items.length).toBeGreaterThan(0);
  for(const item of items){
   expect(item.remote?.provider).toBe("kim");
   expect(assetDownloadInfo(item)).toHaveProperty("downloads");
  }
 });
});
