import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-project99-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega 14 modelos Roblox estáticos com documentação e licença",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch).toHaveLength(14);
 expect(new Set(batch.map(b=>b.geometrySha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual(["roblox"]);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.downloadUrl).toBe(row.file);
  expect(item?.license).toContain("CC0");
  expect(row.partCount).toBeGreaterThan(0);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(bytes.subarray(0,2).toString()).toBe("PK");
  expect(bytes.includes(Buffer.from(row.slug+".rbxmx"))).toBe(true);
  expect(bytes.includes(Buffer.from("LICENSE-CC0.txt"))).toBe(true);
  expect(bytes.includes(Buffer.from("LICENSE-PROJETO-MIT.txt"))).toBe(true);
  expect(sha(bytes)).toBe(row.sha256);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
