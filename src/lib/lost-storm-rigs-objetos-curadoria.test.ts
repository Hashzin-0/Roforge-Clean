import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-lost-storm-rigs-objetos-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { fetchAssetChunk } from "./server/asset-fetch";
import { assetDownload } from "./server/catalog-domain-api";

const sha=(b: Buffer)=>createHash("sha256").update(b).digest("hex");
function members(archive: Buffer) {
 const files=new Map<string,Buffer>();
 let offset=0;
 while(archive.readUInt32LE(offset)===0x04034b50){
  const compressed=archive.readUInt32LE(offset+18);
  const bytes=archive.readUInt32LE(offset+22);
  const nameLen=archive.readUInt16LE(offset+26);
  const extraLen=archive.readUInt16LE(offset+28);
  const start=offset+30+nameLen+extraLen;
  const name=archive.toString("ascii",offset+30,offset+30+nameLen);
  expect(archive.readUInt16LE(offset+6)).toBe(0);
  expect(archive.readUInt16LE(offset+8)).toBe(8);
  expect(start+compressed).toBeLessThanOrEqual(archive.length);
  expect(files.has(name)).toBe(false);
  const decoded=inflateRawSync(archive.subarray(start,start+compressed),{maxOutputLength:bytes});
  expect(decoded.length).toBe(bytes);
  files.set(name,decoded);offset=start+compressed;
 }
 expect(archive.readUInt32LE(offset)).toBe(0x02014b50);
 return files;
}
type Node={name:string; children:Node[]};
function fbxObjects(f:Buffer){
 expect(f.toString("ascii",0,20)).toBe("Kaydara FBX Binary  ");
 const version=f.readUInt32LE(23);
 expect(version).toBeGreaterThanOrEqual(7400);
 const width=version>=7500?8:4, header=3*width+1;
 const value=(at:number)=>{
  if(width===4)return f.readUInt32LE(at);
  const n=f.readBigUInt64LE(at);
  if(n>BigInt(Number.MAX_SAFE_INTEGER))throw new Error("Offset inválido");
  return Number(n);
 };
 function scan(start:number,limit:number,depth=0):Node[]{
  if(depth>24)throw new Error("FBX com hierarquia inesperada");
  const out:Node[]=[];
  for(let at=start;at+header<=limit;){
   const end=value(at);if(end===0)break;
   const props=value(at+2*width),n=f[at+3*width], nameStart=at+header;
   const childStart=nameStart+n+props;
   if(childStart>end||end>limit||end<=at)throw new Error("Limites inválidos");
   const name=f.toString("ascii",nameStart,nameStart+n);
   out.push({name,children:scan(childStart,end,depth+1)});
   at=end;
  }
  return out;
 }
 return scan(27,f.length).find(q=>q.name==="Objects")?.children??[];
}

it("conta dois modelos, não as alternativas reprovadas",async()=>{
 expect(batch.items).toHaveLength(2);
 expect(batch.excluded).toHaveLength(3);
 expect(new Set(batch.items.map(q=>q.geometrySha256)).size).toBe(2);
 for(const p of batch.packs){
  const b=await readFile(p.path);
  expect(b.length).toBe(p.bytes);
  expect(sha(b)).toBe(p.sha256);
 }
});

for(const item of batch.items){
 it("entrega FBX autocontido com uma ação e geometria auditada: "+item.slug,async()=>{
  const e=await getAssetEntry(item.slug);
  if(e?.remote?.provider!=="member")throw new Error("Modelo indisponível");
  expect(e.categories).toEqual(["animations","3d"]);
  expect(e.sourceUrl).toBe(item.sourceUrl);
  expect(e.license).toBe("CC0-1.0");
  expect(e.remote).toEqual(item.delivery);
  const preview=await readFile("public"+item.previewUrl);
  expect(preview.toString("ascii",12,16)).toBe("IHDR");
  expect(sha(preview)).toBe(item.previewSha256);
  const url="https://example.test/api/v3.5/assets/"+item.slug+"/download";
  const response=await assetDownload(new NextRequest(url),item.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  const archive=Buffer.from(await response.arrayBuffer());
  expect(archive.length).toBe(item.archiveBytes);
  expect(sha(archive)).toBe(item.archiveSha256);
  const files=members(archive);
  expect(files.size).toBe(3);
  const fbx=files.get(item.fbxFile), notice=files.get("LICENSE.txt");
  if(!fbx||!notice)throw new Error("FBX ou licença ausente");
  expect(fbx.length).toBe(item.fbxBytes);
  expect(sha(fbx)).toBe(item.fbxSha256);
  expect(notice.toString("utf8")).toContain(item.sourceAnimationUrl);
  expect(notice.toString("utf8")).toContain(item.sourceUrl);
  const objects=fbxObjects(fbx);
  expect(objects.filter(n=>n.name==="AnimationStack")).toHaveLength(1);
  expect(objects.some(n=>n.name==="Geometry")).toBe(true);
  expect(objects.some(n=>n.name==="Deformer")).toBe(true);
  expect(item.validation.rootPosition).toEqual([0,0,0]);
  expect(item.validation.rootWeighted).toBe(false);
  expect(item.validation.robloxStudioTested).toBe(false);
  expect(item.validation.edgeAnalysis.every(m=>m.boundary===0&&m.nonManifold===0&&m.minimumSignedSolidVolume>0)).toBe(true);
  const stream=createHash("sha256");let offset:number|null=0,n=0;
  while(offset!==null){
   const part:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(e,offset);
   expect(part.offset).toBe(offset);
   const b=Buffer.from(part.data,"base64");
   expect(b.length).toBeGreaterThan(0);
   n+=b.length;expect(n).toBeLessThanOrEqual(item.archiveBytes);
   offset=part.nextOffset;stream.update(b);
  }
  expect(n).toBe(item.archiveBytes);
  expect(stream.digest("hex")).toBe(item.archiveSha256);
 });
}
