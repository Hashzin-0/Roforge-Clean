import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-accad-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("verifica capturas ACCAD CC BY da origem até o download no catálogo",async()=>{
 expect(batch.length).toBeGreaterThan(0);
 expect(new Set(batch.map(x=>x.sourceMotionSha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.license).toBe("CC BY 3.0");
  expect(item?.downloadUrl).toBe(row.file);
  const b=await readFile("public"+row.file);
  expect(b.length).toBe(row.bytes);
  expect(b.subarray(0,2).toString()).toBe("PK");
  expect(createHash("sha256").update(b).digest("hex")).toBe(row.sha256);
 }
 const row=batch[0];
 const result=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
 expect(result.status).toBe(200);
 expect(createHash("sha256").update(Buffer.from(await result.arrayBuffer())).digest("hex")).toBe(row.sha256);
},30000);
