import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-khronos-rig-neutro-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function unpack(zip:Buffer){
  const files=new Map<string,Buffer>();let cursor=0;
  while(cursor+30<=zip.length && zip.readUInt32LE(cursor)===0x04034b50){
    expect(zip.readUInt16LE(cursor+6)&9).toBe(0);
    expect(zip.readUInt16LE(cursor+8)).toBe(8);
    const bytes=zip.readUInt32LE(cursor+18), len=zip.readUInt16LE(cursor+26);
    const start=cursor+30+len+zip.readUInt16LE(cursor+28);
    expect(start+bytes).toBeLessThan(zip.length);
    const name=zip.toString("utf8",cursor+30,cursor+30+len);
    expect(files.has(name)).toBe(false);
    files.set(name,inflateRawSync(zip.subarray(start,start+bytes),{maxOutputLength:40000}));
    cursor=start+bytes;
  }
  return files;
}

it("serve o artefato e o esquema sem alterar a licença nem acrescentar arquivo executável",async()=>{
  const asset=await getAssetEntry(record.slug);
  expect(asset?.categories).toEqual(["3d"]);
  expect(asset?.sourceUrl).toBe(record.sourceUrl);
  expect(asset?.license).toBe("CC0-1.0");
  const res=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+record.slug+"/download"),record.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const zip=Buffer.from(await res.arrayBuffer());
  expect(zip.length).toBe(record.bytes);
  expect(sha(zip)).toBe(record.sha256);
  const members=unpack(zip);
  expect([...members.keys()].sort()).toEqual(["CREDITOS.txt","LICENSE.txt","README.txt","manifesto.json","modelo.glb"].sort());
  for(const [name,hash] of Object.entries(record.membersSha256))expect(sha(members.get(name)!)).toBe(hash);
  expect(members.get("CREDITOS.txt")!.toString()).toContain("Marco Hutter");
  expect(members.get("CREDITOS.txt")!.toString()).toContain(record.source.rightsUrl);
  const preview=await readFile("public"+record.preview);
  expect(sha(preview)).toBe(record.previewSha256);
});

type Accessor={bufferView:number;byteOffset?:number;count:number;type:string;componentType:number};
type Glb={buffers:{byteLength:number;uri?:string}[];bufferViews:{buffer:number;byteOffset?:number;byteLength:number;byteStride?:number}[];accessors:Accessor[];nodes:{name:string;children?:number[];translation?:number[]}[];skins:{joints:number[];skeleton:number;inverseBindMatrices:number}[];animations?:unknown[]};

it("preserva pesos e geometria neutros com raiz sem influência e elimina dados de animação",async()=>{
  const zip=await readFile("public"+record.file);
  const b=unpack(zip).get("modelo.glb")!;
  expect(b.toString("ascii",0,4)).toBe("glTF");
  expect(b.readUInt32LE(4)).toBe(2);
  expect(b.readUInt32LE(8)).toBe(b.length);
  expect(sha(b)).toBe(record.source.glbSha256);
  const tail=20+b.readUInt32LE(12);
  expect(b.toString("ascii",tail+4,tail+8)).toBe("BIN\0");
  const g=JSON.parse(b.toString("utf8",20,tail)) as Glb, bin=b.subarray(tail+8);
  expect(g.animations).toBeUndefined();
  expect(g.accessors).toHaveLength(5);
  expect(g.bufferViews).toHaveLength(4);
  expect(g.buffers).toEqual([{byteLength:bin.length}]);
  expect(g.bufferViews.every(v=>v.buffer===0 && (v.byteOffset??0)+v.byteLength<=bin.length)).toBe(true);
  expect(bin.length).toBe(680); // 168 geometry + 320 skin data + 192 bind poses, no clip buffer
  expect(sha(bin.subarray(0,168))).toBe(record.source.originalStaticBuffers["SimpleSkin_geometry.bin"]);
  expect(sha(bin.subarray(168,488))).toBe(record.source.originalStaticBuffers["SimpleSkin_skinningData.bin"]);
  expect(g.accessors[0]?.count).toBe(record.source.triangles*3);
  expect(g.accessors[1]?.count).toBe(record.source.vertices);
  const skin=g.skins[0]!;
  expect(skin.joints).toEqual([1,2,3]);
  expect(g.nodes[skin.skeleton]).toEqual({name:"RigRoot",children:[1]});
  const row=(i:number,a:Accessor)=>{
    const view=g.bufferViews[a.bufferView]!;
    return (view.byteOffset??0)+(a.byteOffset??0)+i*(view.byteStride??64);
  };
  const sums=[];
  for(let i=0;i<record.source.vertices;i++){
    const j0=row(i,g.accessors[2]!), w0=row(i,g.accessors[3]!);
    const weights=[0,1,2,3].map(k=>bin.readFloatLE(w0+k*4));
    const positive=weights.flatMap((weight,k)=>weight>0?[{weight,joint:bin.readUInt16LE(j0+k*2)}]:[]);
    expect(positive.every(p=>p.joint<2)).toBe(true);
    expect(positive.length).toBeLessThanOrEqual(2);
    expect(positive.reduce((s,p)=>s+p.weight,0)).toBeCloseTo(1);
    if(i%2===0)sums.push(weights.slice(0,2));
  }
  expect(sums).toEqual(record.source.weightsRows);
  const inv=g.accessors[skin.inverseBindMatrices]!;
  expect(inv.count).toBe(3);
  for(let i=0;i<inv.count;i++){
    const offset=row(i,inv);
    const matrix=Array.from({length:16},(_,k)=>bin.readFloatLE(offset+k*4));
    // Authored hierarchy has identity orientations and only Ponta translated by +Y.
    expect(matrix[13]!+(g.nodes[skin.joints[i]!]!.translation?.[1]??0)).toBe(0);
    expect([matrix[0],matrix[5],matrix[10],matrix[15]]).toEqual([1,1,1,1]);
  }
});
