import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-oga-sprites-varios-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";
import {fetchAssetChunk} from "./server/asset-fetch";

const digest=(bytes:Buffer)=>createHash("sha256").update(bytes).digest("hex");
it("serve individualmente os 104 PNGs CC0 guardados em três ZIPs",async()=>{
 expect(batch.items).toHaveLength(104);
 expect(batch.items.filter(row=>row.category==="2d")).toHaveLength(21);
 expect(batch.items.filter(row=>row.category==="icons")).toHaveLength(83);
 expect(new Set(batch.items.map(row=>row.rgbaSha256)).size).toBe(104);
 for(const source of batch.sources){
  const bytes=await readFile(source.outputPath);
  expect(bytes).toHaveLength(source.outputBytes);
  expect(digest(bytes)).toBe(source.outputSha256);
 }
 const seen=new Set<string>();
 for(const row of batch.items){
  const item=await getAssetEntry(row.slug);
  if(!item||item.remote?.provider!=="member")throw Error("PNG indisponível");
  expect(item.categories).toEqual([row.category]);
  expect(item.license).toBe("CC0-1.0");
  expect(item.sourceUrl).toBe(row.sourceUrl);
  expect(item.remote).toEqual(row.delivery);
  const url="https://example.test/api/v3.5/assets/"+row.slug+"/download";
  const preview=await assetDownload(new NextRequest(url+"?preview=1"),row.slug);
  expect(preview.status).toBe(200);
  expect(preview.headers.get("content-type")).toBe("image/png");
  expect(preview.headers.get("content-disposition")).toMatch(/^inline/);
  const bytes=Buffer.from(await preview.arrayBuffer());
  expect(bytes.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(bytes.readUInt32BE(16)).toBe(row.width);
  expect(bytes.readUInt32BE(20)).toBe(row.height);
  expect(digest(bytes)).toBe(row.delivery.sha256);
  if(!seen.has(row.sourceUrl)){
   seen.add(row.sourceUrl);
   const download=await assetDownload(new NextRequest(url),row.slug);
   expect(download.status).toBe(200);
   expect(download.headers.get("content-disposition")).toMatch(/^attachment/);
   expect(Buffer.from(await download.arrayBuffer())).toEqual(bytes);
   const chunk=await fetchAssetChunk(item,0);
   expect(Buffer.from(chunk.data,"base64")).toEqual(bytes);
   expect(chunk.sha256).toBe(row.delivery.sha256);
  }
 }
 expect(seen.size).toBe(3);
},30_000);
