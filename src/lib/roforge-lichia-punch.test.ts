import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {it, expect} from "vitest";
import proof from "../../assets/curadoria-roforge-lichia-punch-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";
const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
it("conserva três formas distintas e uma amostra de áudio separada",()=>{
  expect(proof.items).toHaveLength(4);
  expect(new Set(proof.items.map(p=>p.sha256)).size).toBe(4);
});
it.each(proof.items)("serve o recurso original $slug",async(p)=>{
  const entry=await getAssetEntry(p.slug);
  expect(entry?.downloadUrl).toBe(p.file);
  expect(entry?.license).toBe("CC0-1.0");
  const r=await assetDownload(new NextRequest("https://roforge.test/api/v3.5/assets/"+p.slug+"/download"),p.slug);
  expect(r.status).toBe(200);
  const bytes=Buffer.from(await r.arrayBuffer());
  expect(sha(bytes)).toBe(p.sha256);
  if("triangles" in p){
    expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
    const start=30+bytes.readUInt16LE(26)+bytes.readUInt16LE(28);
    const glb=inflateRawSync(bytes.subarray(start,start+bytes.readUInt32LE(18)),{maxOutputLength:1_000_000});
    expect(sha(glb)).toBe(p.modelSha256);
    const n=glb.readUInt32LE(12);
    const doc=JSON.parse(glb.toString("utf8",20,20+n));
    expect(doc.images).toHaveLength(1);
    expect(doc.images.every((x:{uri?:string})=>x.uri===undefined)).toBe(true);
    expect(doc.buffers.every((x:{uri?:string})=>x.uri===undefined)).toBe(true);
    expect(doc.meshes.flatMap((x:{primitives:{indices:number}[]})=>x.primitives).reduce((acc:number,x:{indices:number})=>acc+doc.accessors[x.indices].count/3,0)).toBe(p.triangles);
    const preview=await readFile("public"+p.preview);
    expect(sha(preview)).toBe(p.previewSha256);
  }else{
    expect(bytes.toString("ascii",0,4)).toBe("RIFF");
    expect(bytes.readUInt16LE(22)).toBe(1);
    expect(bytes.readUInt32LE(24)).toBe(48000);
    expect(bytes.readUInt32LE(40)/2).toBe(19440);
  }
});
