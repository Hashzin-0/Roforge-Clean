import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-openrig-r15-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega dois emotes de animação R15 em pacotes MIT",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch).toHaveLength(2);
 expect(new Set(batch.map(x=>x.motionSha256)).size).toBe(2);
 expect(batch.map(x=>x.markers)).toEqual([0,3]);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.categories).toEqual(["r15","animations"]);
  expect(item?.license).toBe("MIT");
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.subarray(0,2).toString()).toBe("PK");
  expect(bytes.includes(Buffer.from(row.slug+".rbxmx"))).toBe(true);
  expect(bytes.includes(Buffer.from("LICENSE.txt"))).toBe(true);
  expect(bytes.length).toBe(row.bytes);
  expect(sha(bytes)).toBe(row.sha256);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
