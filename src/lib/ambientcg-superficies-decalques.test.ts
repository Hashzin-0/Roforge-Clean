import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-ambientcg-superficies-decalques-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("redireciona superfícies e decalques 1K ambientCG com licença CC0",async()=>{
 expect(batch).toHaveLength(30);
 expect(batch.filter(row=>row.assetType==="Decal")).toHaveLength(7);
 expect(new Set(batch.map(row=>row.family)).size).toBe(batch.length);
 expect(new Set(batch.map(x=>x.assetId)).size).toBe(batch.length);
 expect(new Set(batch.map(x=>x.maps.Color.sha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual(["materials"]);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.sizeBytes).toBe(row.bytes);
  expect(item?.remote).toEqual({provider:"ambientcg",assetId:row.assetId});
  const result=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(result.status).toBe(307);
  expect(result.headers.get("location")).toBe(row.downloadUrl);
 }
},30000);
