import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-oga-vfx-atlas-historicos-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownload} from "./server/catalog-domain-api";

const hash=(b:Buffer)=>createHash("sha256").update(b).digest("hex");

it("conta famílias, não quadros ou versões, e mantém os quatro arquivos originais da curadoria",async()=>{
 expect(batch.items).toHaveLength(20);
 expect(new Set(batch.items.map(r=>r.sha256)).size).toBe(20);
 expect(batch.items.reduce((n,r)=>n+r.frames,0)).toBe(606);
 expect(Object.keys(batch.sources)).toHaveLength(14);
 expect(batch.packs).toHaveLength(4);
 for(const p of batch.packs){
  const data=await readFile(p.path);
  expect(data.length).toBe(p.bytes);
  expect(hash(data)).toBe(p.sha256);
 }
});

for(const row of batch.items){
 it("entrega atlas RGBA com dimensões e ordem registradas: "+row.slug,async()=>{
  const item=await getAssetEntry(row.slug);
  if(item?.remote?.provider!=="member")throw new Error("VFX indisponível");
  expect(item.remote).toEqual(row.delivery);
  const src=batch.sources[row.sourceKey as keyof typeof batch.sources];
  expect(item.sourceUrl).toBe(src.url);
  expect(item.categories).toEqual(["vfx","animations"]);
  expect(item.license).toBe(src.license);
  expect(item.previewUrl).toBe(row.previewUrl);
  const preview=await readFile("public"+row.previewUrl);
  expect(preview.toString("ascii",8,12)).toBe("WEBP");
  expect(preview.indexOf("ANIM")).toBeGreaterThan(0);
  expect(hash(preview)).toBe(row.previewSha256);
  const origin="https://example.test/api/v3.5/assets/"+row.slug+"/download";
  const result=await assetDownload(new NextRequest(origin),row.slug);
  expect(result.status).toBe(200);
  expect(result.headers.get("content-type")).toBe("image/png");
  const b=Buffer.from(await result.arrayBuffer());
  expect(b.length).toBe(row.bytes);
  expect(hash(b)).toBe(row.sha256);
  expect(b.toString("ascii",12,16)).toBe("IHDR");
  expect(b.readUInt32BE(16)).toBe(row.columns*row.cellPixels);
  expect(b.readUInt32BE(20)).toBe(row.rows*row.cellPixels);
  expect(b[25]).toBe(6);
  expect(row.frames).toBeGreaterThan(0);
  expect(row.frames).toBeLessThanOrEqual(row.rows*row.columns);
  const hs=createHash("sha256");
  let offset:number|null=0, size=0;
  while(offset!==null){
   const p:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(item,offset);
   const data=Buffer.from(p.data,"base64");
   expect(p.offset).toBe(offset);
   expect(data.length).toBeGreaterThan(0);
   size+=data.length;
   expect(size).toBeLessThanOrEqual(row.bytes);
   hs.update(data);
   offset=p.nextOffset;
   if(offset!==null)expect(offset).toBe(size);
  }
  expect(size).toBe(row.bytes);
  expect(hs.digest("hex")).toBe(row.sha256);
 });
}
