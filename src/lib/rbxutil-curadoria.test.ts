import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-rbxutil-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega cada módulo Luau MIT no catálogo Roblox",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch.length).toBeGreaterThan(0);
 expect(new Set(batch.map(x=>x.sourceSha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual(["roblox"]);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.license).toBe("MIT");
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(bytes.subarray(0,2).toString()).toBe("PK");
  expect(sha(bytes)).toBe(row.sha256);
  const result=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(result.status).toBe(200);
  expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
