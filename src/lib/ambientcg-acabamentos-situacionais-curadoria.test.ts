import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-ambientcg-acabamentos-situacionais-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

const digest=(b:Buffer)=>createHash("sha256").update(b).digest("hex");

it("conta um material por ID e mantém a proveniência dos mapas 1K",()=>{
 expect(batch.items).toHaveLength(34);
 expect(new Set(batch.items.map(x=>x.assetId)).size).toBe(34);
 expect(new Set(batch.items.map(x=>x.sha256)).size).toBe(34);
 expect(new Set(batch.items.map(x=>x.maps.Color.sha256)).size).toBe(34);
 expect(batch.items.reduce((n,x)=>n+Object.keys(x.maps).length,0)).toBe(205);
 expect(batch.items.filter(row=>row.ancillaryMapDimensionsDiffer.length).map(row=>[row.assetId,row.ancillaryMapDimensionsDiffer])).toEqual([["FlowerSet001",["AmbientOcclusion"]]]);
 for(const x of batch.items){
  expect(x.license).toBe("CC0-1.0");
  expect(x.sourceUrl).toBe("https://ambientcg.com/a/"+x.assetId);
  expect(x.maps.NormalGL.dimensions).toEqual(x.maps.Color.dimensions);
  expect(x.maps.Roughness.dimensions).toEqual(x.maps.Color.dimensions);
  expect(Math.max(...x.maps.Color.dimensions)).toBe(1024);
 }
});

for(const row of batch.items){
 it("redireciona ao ZIP oficial e verifica a prévia: "+row.assetId,async()=>{
  const item=await getAssetEntry(row.slug);
  if(item?.remote?.provider!=="ambientcg")throw new Error("Material indisponível");
  expect(item.remote.assetId).toBe(row.assetId);
  expect(item.categories).toEqual(["materials"]);
  expect(item.license).toBe(row.license);
  expect(item.sourceUrl).toBe(row.sourceUrl);
  expect(item.sizeBytes).toBe(row.bytes);
  expect(item.previewUrl).toBe(row.previewPath.replace(/^public/,""));
  const preview=await readFile(row.previewPath);
  expect(preview.toString("ascii",8,12)).toBe("WEBP");
  expect(digest(preview)).toBe(row.previewSha256);
  const result=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+row.slug+"/download"),row.slug);
  expect(result.status).toBe(307);
  expect(result.headers.get("location")).toBe(row.downloadUrl);
 });
}
