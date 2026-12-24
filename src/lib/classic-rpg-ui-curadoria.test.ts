import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-classic-rpg-ui-20261221.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("entrega componentes RPG CC0, com estados agrupados por finalidade",async()=>{
 const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 expect(batch).toHaveLength(13);
 expect(batch.filter(row=>row.category==="ux")).toHaveLength(7);
 const parts=batch.flatMap(row=>row.parts);
 expect(new Set(parts.map(part=>part.rgbaSha256)).size).toBe(parts.length);
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.license).toBe("CC0-1.0");
  expect(item?.categories).toEqual([row.category]);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.previewUrl).toBe(row.preview);
  expect(item?.downloadUrl).toBe(row.file);
  expect(sha(await readFile("public"+row.preview))).toBe(row.previewSha256);
  const zip=row.parts.length>1;
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(bytes.subarray(0,zip?2:4).toString("hex")).toBe(zip?"504b":"89504e47");
  expect(sha(bytes)).toBe(row.sha256);
  const response=await assetDownload(new NextRequest("https://example.test/assets/"+row.slug+"/download"),row.slug);
  expect(response.status).toBe(200);
  expect(sha(Buffer.from(await response.arrayBuffer()))).toBe(row.sha256);
 }
},30000);
