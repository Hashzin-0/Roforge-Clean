import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-kenney-input-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("serve 12 conjuntos Kenney CC0 de orientação de entrada",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch).toHaveLength(12);
 const icons=batch.flatMap(x=>x.parts);
 expect(new Set(icons.map(x=>x.rgbaSha256)).size).toBe(icons.length);
 expect(new Set(batch.map(x=>x.sourceArchiveSha256)).size).toBe(1);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual(["ux"]);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.previewUrl).toBe(row.preview);
  expect(item?.downloadUrl).toBe(row.file);
  expect(sha(await readFile("public"+row.preview))).toBe(row.previewSha256);
  const bytes=await readFile("public"+row.file);
  expect(bytes.subarray(0,2).toString()).toBe("PK");
  expect(bytes.includes(Buffer.from("LICENSE.txt"))).toBe(true);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  const result=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(result.status).toBe(200);
  expect(sha(Buffer.from(await result.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
