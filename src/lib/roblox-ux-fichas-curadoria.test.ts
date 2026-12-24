import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-roblox-ux-fichas-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("serve três fichas acessíveis de QA com HTML e CSV",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch.length).toBe(3);
 expect(new Set(batch.map(x=>x.htmlSha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual([row.category,"roblox"]);
  expect(item?.license).toBe("CC-BY-4.0");
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.previewKind).toBe("none");
  expect(row.caseIds).toHaveLength(4);
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  expect(bytes.includes(Buffer.from("ficha.html"))).toBe(true);
  expect(bytes.includes(Buffer.from("ORIGEM-E-LICENCA.txt"))).toBe(true);
  expect(bytes.includes(Buffer.from("cenarios.csv"))).toBe(true);
  expect(bytes.includes(Buffer.from("LICENSE.txt"))).toBe(true);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
