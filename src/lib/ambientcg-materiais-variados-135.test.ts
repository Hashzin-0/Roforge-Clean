import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-ambientcg-materiais-variados-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega ZIPs ambientCG originais com IDs distintos e licença CC0",async()=>{
 expect(batch.length).toBeGreaterThanOrEqual(8);
 expect(new Set(batch.map(x=>x.assetId)).size).toBe(batch.length);
 expect(new Set(batch.map(x=>x.maps.Color.sha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.sizeBytes).toBe(row.bytes);
  expect(item?.remote).toEqual({provider:"ambientcg",assetId:row.assetId});
  const result=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(result.status).toBe(307);
  expect(result.headers.get("location")).toBe(row.downloadUrl);
 }
},30000);
