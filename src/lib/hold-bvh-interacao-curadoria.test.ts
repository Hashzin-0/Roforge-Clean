import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-hold-interacao-locomocao-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownload} from "./server/catalog-domain-api";

const digest=(b:Buffer)=>createHash("sha256").update(b).digest("hex");

function originalMember(data:Buffer,wanted:string){
 let p=0;
 while(p+30<=data.length&&data.readUInt32LE(p)===0x04034b50){
  const flags=data.readUInt16LE(p+6),method=data.readUInt16LE(p+8);
  const length=data.readUInt32LE(p+18),size=data.readUInt32LE(p+22);
  const n=data.readUInt16LE(p+26),e=data.readUInt16LE(p+28);
  const key=data.toString("utf8",p+30,p+30+n),start=p+30+n+e,end=start+length;
  if(end>data.length||flags!==0||size>2_000_000)throw new Error("Membro ZIP inesperado");
  if(key===wanted){
   const bytes=data.subarray(start,end);
   if(method===0)return bytes;
   if(method!==8)throw new Error("Método inesperado");
   return inflateRawSync(bytes,{maxOutputLength:size});
  }
  p=end;
 }
 throw new Error("Membro ausente: "+wanted);
}

it("não conta quadros, espelhos ou escala de robô como famílias",async()=>{
 expect(batch.items).toHaveLength(12);
 expect(batch.items.reduce((n,r)=>n+r.frames,0)).toBe(7572);
 expect(new Set(batch.items.map(r=>r.clipSha256)).size).toBe(12);
 expect(new Set(batch.items.map(r=>r.sourcePath)).size).toBe(12);
 expect(batch.items.every(r=>r.sourcePath.startsWith("data/bvh/100_percent_scale/")&&!r.sourcePath.includes("mirrored"))).toBe(true);
 for(const p of batch.packs){
  const bytes=await readFile(p.path);
  expect(bytes.length).toBe(p.bytes);
  expect(digest(bytes)).toBe(p.sha256);
 }
});

for(const row of batch.items){
 it("entrega BVH original do recorte e manifesto de origem: "+row.slug,async()=>{
  const entry=await getAssetEntry(row.slug);
  if(entry?.remote?.provider!=="member")throw new Error("BVH indisponível");
  expect(entry.remote).toEqual(row.delivery);
  expect(entry.categories).toEqual(["animations"]);
  expect(entry.sourceUrl).toBe(row.sourceUrl);
  expect(entry.license).toBe("CC-BY-4.0");
  expect(entry.previewUrl).toBe(row.previewUrl);
  const preview=await readFile("public"+row.previewUrl);
  expect(preview.toString("ascii",8,12)).toBe("WEBP");
  expect(preview.indexOf("ANIM")).toBeGreaterThan(0);
  expect(digest(preview)).toBe(row.previewSha256);
  const res=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+row.slug+"/download"),row.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const b=Buffer.from(await res.arrayBuffer());
  expect(b.length).toBe(row.bytes);
  expect(digest(b)).toBe(row.sha256);
  const data=originalMember(b,"movimento.bvh");
  expect(data.length).toBe(row.clipBytes);
  expect(digest(data)).toBe(row.clipSha256);
  expect(data.toString("ascii",0,9)).toBe("HIERARCHY");
  const text=data.toString("ascii");
  expect(text).toContain("\nFrames: "+row.frames+"\n");
  expect(Number(text.match(/Frame Time: ([0-9.]+)/)?.[1])).toBe(row.frameTime);
  expect(digest(originalMember(b,"LICENSE.txt"))).toBe(batch.source.licenseSha256);
  expect(JSON.parse(originalMember(b,"ORIGEM.json").toString()).sourceSha256).toBe(row.sourceSha256);
  const hs=createHash("sha256");
  let offset:number|null=0,bytes=0;
  while(offset!==null){
   const p:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(entry,offset);
   expect(p.offset).toBe(offset);
   const data=Buffer.from(p.data,"base64");
   expect(data.length).toBeGreaterThan(0);
   hs.update(data);
   bytes+=data.length;
   expect(bytes).toBeLessThanOrEqual(row.bytes);
   offset=p.nextOffset;
   if(offset!==null)expect(offset).toBe(bytes);
  }
  expect(bytes).toBe(row.bytes);
  expect(hs.digest("hex")).toBe(row.sha256);
 });
}
