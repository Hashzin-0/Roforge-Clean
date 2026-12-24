import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-ninja-adventure-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega o mapa editável e sete sprites de Ninja Adventure",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch).toHaveLength(8);
 const map=batch.find(x=>x.category==="maps");
 expect(map?.cells).toBe(3540);
 expect(map?.excludedInteractiveCells).toBe(48);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.categories).toEqual([row.category]);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  if(row.category==="maps"){
   expect(bytes.subarray(0,2).toString()).toBe("PK");
   expect(bytes.includes(Buffer.from("content/map/map_village.tscn"))).toBe(true);
   expect(bytes.includes(Buffer.from(".gdscript"))).toBe(false);
  }
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
