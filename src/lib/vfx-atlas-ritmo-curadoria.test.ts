import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-vfx-atlas-ritmo-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownload} from "./server/catalog-domain-api";
const hash=(data:Buffer)=>createHash("sha256").update(data).digest("hex");

function unpack(data:Buffer):Map<string,Buffer>{
 const items=new Map<string,Buffer>();
 let o=0;
 while(data.readUInt32LE(o)===0x04034b50){
  const flags=data.readUInt16LE(o+6);
  const method=data.readUInt16LE(o+8);
  const compressed=data.readUInt32LE(o+18);
  const bytes=data.readUInt32LE(o+22);
  const nameLen=data.readUInt16LE(o+26);
  const extraLen=data.readUInt16LE(o+28);
  const start=o+30+nameLen+extraLen;
  const name=data.toString("ascii",o+30,o+30+nameLen);
  if(flags!==0||method!==8||start+compressed>data.length||items.has(name))throw new Error("Membro ZIP inválido");
  const raw=inflateRawSync(data.subarray(start,start+compressed),{maxOutputLength:bytes});
  if(raw.length!==bytes)throw new Error("Tamanho inconsistente");
  items.set(name,raw);
  o=start+compressed;
 }
 expect(data.readUInt32LE(o)).toBe(0x02014b50);
 return items;
}

it("conta famílias em vez de quadros, tamanhos ou camadas",async()=>{
 expect(batch.items).toHaveLength(18);
 expect(batch.items.reduce((n,r)=>n+r.frameCount,0)).toBe(669);
 expect(new Set(batch.items.map(r=>r.normalizedRgbaSha256)).size).toBe(18);
 expect(Object.keys(batch.sources)).toHaveLength(6);
 for(const p of batch.packs){
  const raw=await readFile(p.path);
  expect(raw.length).toBe(p.bytes);
  expect(hash(raw)).toBe(p.sha256);
 }
});

for(const row of batch.items){
 it("entrega atlas, tempos, retângulos e licença: "+row.slug,async()=>{
  const entry=await getAssetEntry(row.slug);
  if(entry?.remote?.provider!=="member")throw new Error("Atlas indisponível");
  expect(entry.remote).toEqual(row.delivery);
  expect(entry.categories).toEqual(["vfx","animations"]);
  expect(entry.sourceUrl).toBe(row.sourceUrl);
  expect(entry.license).toBe(row.license);
  const preview=await readFile("public"+row.previewUrl);
  expect(preview.toString("ascii",8,12)).toBe("WEBP");
  expect(preview.indexOf("ANIM")).toBeGreaterThan(0);
  expect(hash(preview)).toBe(row.previewSha256);
  const url="https://example.test/api/v3.5/assets/"+row.slug+"/download";
  const result=await assetDownload(new NextRequest(url),row.slug);
  expect(result.status).toBe(200);
  expect(result.headers.get("content-type")).toBe("application/zip");
  const data=Buffer.from(await result.arrayBuffer());
  expect(data.length).toBe(row.bytes);
  expect(hash(data)).toBe(row.sha256);
  const files=unpack(data);
  expect(files.size).toBe(row.pages.length+2);
  const atlas=files.get("atlas.json");
  const license=files.get("LICENSE.txt");
  if(!atlas||!license)throw new Error("Metadados ou licença ausentes");
  expect(hash(atlas)).toBe(row.atlasJsonSha256);
  expect(hash(license)).toBe(row.licenseNoticeSha256);
  if(row.license==="MIT")expect(license.toString("utf8")).toContain("Copyright (c) 2026 Long Nguyen");
  else expect(license.toString("utf8")).toContain(row.licenseUrl);
  const meta=JSON.parse(atlas.toString("utf8")) as {
    frameCount:number;pages:typeof row.pages;frames:{page:string;x:number;y:number;w:number;h:number;durationMs:number}[];
  };
  expect(meta.frameCount).toBe(row.frameCount);
  expect(meta.pages).toEqual(row.pages);
  expect(meta.frames).toHaveLength(row.frameCount);
  expect(meta.frames.map(f=>f.durationMs)).toEqual(row.frameDurationMs);
  expect(meta.frames.reduce((n,f)=>n+f.durationMs,0)).toBe(row.totalDurationMs);
  for(const page of meta.pages){
   const png=files.get(page.file);
   if(!png)throw new Error("Página de atlas ausente");
   expect(png.toString("ascii",12,16)).toBe("IHDR");
   expect(png.readUInt32BE(16)).toBe(page.width);
   expect(png.readUInt32BE(20)).toBe(page.height);
   expect(png[25]).toBe(6);
   expect(page.width).toBeLessThanOrEqual(1024);
   expect(page.height).toBeLessThanOrEqual(1024);
   expect(hash(png)).toBe(page.sha256);
   const frames=meta.frames.filter(f=>f.page===page.file);
   expect(frames).toHaveLength(page.count);
   expect(new Set(frames.map(f=>f.x+":"+f.y)).size).toBe(frames.length);
   for(const f of frames){
    expect(f.x).toBeGreaterThanOrEqual(0);
    expect(f.y).toBeGreaterThanOrEqual(0);
    expect(f.x+f.w).toBeLessThanOrEqual(page.width);
    expect(f.y+f.h).toBeLessThanOrEqual(page.height);
    expect([f.w,f.h]).toEqual(row.frameSize);
   }
  }
  let offset:number|null=0,len=0;
  const chain=createHash("sha256");
  while(offset!==null){
   const part:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(entry,offset);
   expect(part.offset).toBe(offset);
   const raw=Buffer.from(part.data,"base64");
   expect(raw.length).toBeGreaterThan(0);
   len+=raw.length;expect(len).toBeLessThanOrEqual(row.bytes);
   chain.update(raw);offset=part.nextOffset;
  }
  expect(len).toBe(row.bytes);
  expect(chain.digest("hex")).toBe(row.sha256);
 });
}
