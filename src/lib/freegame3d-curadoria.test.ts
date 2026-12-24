import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-freegame3d.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega os GLBs japoneses hospedados, com hash e origem transparentes",async()=>{
 expect(batch).toHaveLength(8);
 expect(new Set(batch.map(x=>x.sha256)).size).toBe(batch.length);
 for(const row of batch){
  expect(row.generatedWithAI).toBe(true);
  const item=await getAssetEntry(row.slug);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.downloadUrl).toBe(row.path);
  expect(item?.tags).toContain("gerado com IA");
  const file=await readFile("public"+row.path);
  expect(file.length).toBe(row.bytes);
  expect(file.subarray(0,4).toString()).toBe("glTF");
  expect(createHash("sha256").update(file).digest("hex")).toBe(row.sha256);
 }
 const row=batch[0];
 const r=await assetDownload(new NextRequest("https://example.test/download"),row.slug);
 expect(r.status).toBe(200);
 expect(createHash("sha256").update(Buffer.from(await r.arrayBuffer())).digest("hex")).toBe(row.sha256);
},30000);
