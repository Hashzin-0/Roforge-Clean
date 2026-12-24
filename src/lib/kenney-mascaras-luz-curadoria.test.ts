import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-kenney-mascaras-luz-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("serve prévias e downloads das máscaras de luz CC0 de Kenney",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch.length).toBe(8);
 expect(new Set(batch.map(x=>x.rgbaSha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual([row.category]);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.previewUrl).toBe(row.file);
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/png");
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
