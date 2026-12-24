import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-kenney-recentes.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";

it("indexa 36 recursos Kenney distintos e entrega amostras de cada formato",async()=>{
 expect(batch).toHaveLength(36);
 expect(new Set(batch.map(x=>x.slug)).size).toBe(36);
 expect(new Set(batch.map(x=>x.sha256)).size).toBe(36);
 const formats=new Set<string>();
 for(const row of batch){
  const item=await getAssetEntry(row.slug);
  expect(item?.sourceUrl).toBe(row.sourceUrl);
  expect(item?.downloadUrl).toBe(row.file);
  const bytes=await readFile("public"+row.file);
  expect(bytes.length).toBe(row.bytes);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(row.sha256);
  if(item&&!formats.has(item.format)){
   formats.add(item.format);
   const response=await assetDownload(new NextRequest("https://example.test/"+row.slug),row.slug);
   expect(response.status).toBe(200);
   expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
  }
 }
 expect(formats).toEqual(new Set(["PNG","GLB","ZIP"]));
},30000);
