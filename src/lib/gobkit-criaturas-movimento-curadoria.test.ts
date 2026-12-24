import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-gobkit-criaturas-movimento-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownload} from "./server/catalog-domain-api";

const digest=(b:Buffer)=>createHash("sha256").update(b).digest("hex");

it("conta uma família de criatura, não cada ação da fonte",async()=>{
 expect(batch.items).toHaveLength(42);
 expect(new Set(batch.items.map(r=>r.sha256)).size).toBe(42);
 expect(new Set(batch.items.map(r=>r.geometrySignature)).size).toBe(42);
 expect(batch.items.every(r=>r.joints===16)).toBe(true);
 expect(batch.items.reduce((n,r)=>n+r.originalClips.length,0)).toBe(282);
 for(const p of batch.packs){
  const b=await readFile(p.path);
  expect(b.length).toBe(p.bytes);
  expect(digest(b)).toBe(p.sha256);
 }
});

for(const row of batch.items){
 it("entrega GLB com malha, skin e uma ação original: "+row.slug,async()=>{
  const entry=await getAssetEntry(row.slug);
  if(entry?.remote?.provider!=="member")throw new Error("Criatura indisponível");
  expect(entry.remote).toEqual(row.delivery);
  expect(entry.categories).toEqual(["animations","3d"]);
  expect(entry.license).toBe("CC0-1.0");
  expect(entry.sourceUrl).toBe(row.sourceUrl);
  const url="https://example.test/api/v3.5/assets/"+row.slug+"/download";
  for(const preview of [false,true]){
   const r=await assetDownload(new NextRequest(url+(preview?"?preview=1":"")),row.slug);
   expect(r.status).toBe(200);
   expect(r.headers.get("content-type")).toBe("model/gltf-binary");
   expect(r.headers.get("content-disposition")).toMatch(preview?/^inline/:/^attachment/);
   const b=Buffer.from(await r.arrayBuffer());
   expect(b.length).toBe(row.bytes);
   expect(digest(b)).toBe(row.sha256);
   expect(b.toString("ascii",0,4)).toBe("glTF");
   expect(b.readUInt32LE(4)).toBe(2);
   expect(b.readUInt32LE(8)).toBe(row.bytes);
   const model=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12))) as {
    asset:{extras:{license:string;sourceSha256:string}};
    animations:{name:string;channels:unknown[]}[];
    meshes:unknown[];
    skins:{joints:number[]}[];
    images:{bufferView:number;uri?:string}[];
   };
   expect(model.animations).toHaveLength(1);
   expect(model.animations[0].name).toBe(row.retainedClip.name);
   expect(model.animations[0].channels).toHaveLength(row.retainedClip.channels);
   expect(model.skins).toHaveLength(1);
   expect(model.skins[0].joints).toHaveLength(row.joints);
   expect(model.meshes.length).toBeGreaterThan(0);
   expect(model.images.every(i=>Number.isInteger(i.bufferView)&&i.uri===undefined)).toBe(true);
   expect(model.asset.extras).toMatchObject({license:"CC0-1.0",sourceSha256:row.sourceSha256});
  }
  const hs=createHash("sha256");
  let offset:number|null=0,size=0;
  while(offset!==null){
   const p:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(entry,offset);
   expect(p.offset).toBe(offset);
   const data=Buffer.from(p.data,"base64");
   expect(data.length).toBeGreaterThan(0);
   hs.update(data);
   size+=data.length;
   expect(size).toBeLessThanOrEqual(row.bytes);
   offset=p.nextOffset;
   if(offset!==null)expect(offset).toBe(size);
  }
  expect(size).toBe(row.bytes);
  expect(hs.digest("hex")).toBe(row.sha256);
 });
}
