import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-ansimuz-paisagens-banners-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("serve cinco banners CC0 de Ansimuz, com camadas originais",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch.length).toBe(5);
 expect(new Set(batch.map(x=>x.artSha256)).size).toBe(batch.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual([row.category,"2d"]);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.previewUrl).toBe(row.preview);
  expect(sha(await readFile("public"+row.preview))).toBe(row.previewSha256);
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  expect(bytes.includes(Buffer.from("banner-1600x900.png"))).toBe(true);
  expect(bytes.includes(Buffer.from("ORIGEM-E-LICENCA.txt"))).toBe(true);
  for(const layer of row.layers) expect(bytes.includes(Buffer.from("camadas/"+layer.path.split("/").at(-1)))).toBe(true);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
