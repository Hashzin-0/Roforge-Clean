import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-blockrig-gestos-nativos-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {fetchAssetChunk} from "./server/asset-fetch";
import {assetDownload} from "./server/catalog-domain-api";

const hash=(bytes:Buffer)=>createHash("sha256").update(bytes).digest("hex");
function unpack(data:Buffer){
  let offset=0;
  const files=new Map<string,Buffer>();
  while(data.readUInt32LE(offset)===0x04034b50){
    const flags=data.readUInt16LE(offset+6), method=data.readUInt16LE(offset+8);
    const compressed=data.readUInt32LE(offset+18), bytes=data.readUInt32LE(offset+22);
    const n=data.readUInt16LE(offset+26), e=data.readUInt16LE(offset+28);
    const name=data.toString("ascii",offset+30,offset+30+n);
    const start=offset+30+n+e;
    if(flags!==0||method!==8||start+compressed>data.length||files.has(name))throw new Error("ZIP inválido");
    const raw=inflateRawSync(data.subarray(start,start+compressed),{maxOutputLength:bytes});
    expect(raw.length).toBe(bytes);
    files.set(name,raw);offset=start+compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("registra 11 gestos, sem contar 4 variantes R6 duas vezes",async()=>{
  expect(batch.items).toHaveLength(11);
  expect(batch.items.filter(r=>r.variants.length===2)).toHaveLength(4);
  expect(batch.items.reduce((n,r)=>n+r.variants.length,0)).toBe(15);
  expect(new Set(batch.items.map(r=>r.sourceMotionSha256)).size).toBe(11);
  for(const p of batch.packs){
    const b=await readFile(p.path);
    expect(b.length).toBe(p.bytes);
    expect(hash(b)).toBe(p.sha256);
  }
});

for(const row of batch.items){
  it("entrega sequências editáveis com autoria e rigs registrados: "+row.slug,async()=>{
    const i=await getAssetEntry(row.slug);
    if(i?.remote?.provider!=="member")throw new Error("Lote indisponível");
    expect(i.categories).toEqual(["animations",...row.variants.map(x=>x.rig.toLowerCase())]);
    expect(i.sourceUrl).toBe(row.sourceUrl);
    expect(i.license).toBe("MIT");
    expect(i.remote).toEqual(row.delivery);
    expect(i.previewUrl).toBe(row.previewUrl);
    const cover=await readFile("public"+row.previewUrl);
    expect(cover.toString("ascii",8,12)).toBe("WEBP");
    expect(cover.indexOf("ANIM")).toBeGreaterThan(0);
    expect(hash(cover)).toBe(row.previewSha256);
    const url="https://example.test/api/v3.5/assets/"+row.slug+"/download";
    const res=await assetDownload(new NextRequest(url),row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const raw=Buffer.from(await res.arrayBuffer());
    expect(raw.length).toBe(row.archiveBytes);
    expect(hash(raw)).toBe(row.archiveSha256);
    const members=unpack(raw);
    expect(members.size).toBe(row.variants.length+3);
    const notice=members.get("LICENSE.txt"), authored=members.get("poses-originais.json");
    if(!notice||!authored)throw new Error("Créditos ou poses ausentes");
    expect(hash(notice)).toBe(batch.source.licenseSha256);
    expect(notice.toString("utf8")).toContain("Copyright (c) 2026 dimasma0305");
    const orig=JSON.parse(authored.toString("utf8")) as {keyframes:unknown[];markers:typeof row.markers};
    expect(orig.keyframes).toHaveLength(row.sourceKeyframes);
    expect(orig.markers).toEqual(row.markers);
    for(const r of row.variants){
      const binary=members.get(r.file);
      if(!binary)throw new Error("RBXMX ausente");
      expect(hash(binary)).toBe(r.sha256);
      expect(binary.length).toBe(r.bytes);
      const xml=binary.toString("utf8");
      expect(Array.from(xml.matchAll(/<Item class="(.*?)"/g)).every(m=>
        ["KeyframeSequence","Keyframe","KeyframeMarker","Pose"].includes(m[1]))).toBe(true);
      expect(xml).not.toMatch(/rbxassetid:|<!DOCTYPE|<!ENTITY|ProtectedString/);
      expect(xml.match(/<Item class="KeyframeSequence"/g)).toHaveLength(1);
      expect(xml.match(/<Item class="Keyframe"/g)).toHaveLength(r.keyframes);
      for(const part of r.drivenParts)expect(xml).toContain('name="Name">'+part+'</string>');
      expect(xml.includes('name="Name">Torso</string>')).toBe(r.rig==="R6");
      expect(xml.includes('name="Name">LowerTorso</string>')).toBe(r.rig==="R15");
      expect(xml).toContain('name="Loop">'+String(row.loop)+'</bool>');
      const times=Array.from(xml.matchAll(/<float name="Time">([^<]+)<\/float>/g),m=>Number(m[1]));
      expect(times[0]).toBe(0);
      expect(times.at(-1)).toBeCloseTo(row.durationSeconds,8);
      expect(times.slice(1).every((t,j)=>t>times[j])).toBe(true);
      expect(xml.match(/<Item class="KeyframeMarker"/g)?.length??0).toBe(row.markers.length);
    }
    let offset:number|null=0,n=0;
    const chain=createHash("sha256");
    while(offset!==null){
      const chunk:Awaited<ReturnType<typeof fetchAssetChunk>>=await fetchAssetChunk(i,offset);
      const b=Buffer.from(chunk.data,"base64");
      expect(chunk.offset).toBe(offset);
      expect(b.length).toBeGreaterThan(0);
      n+=b.length;expect(n).toBeLessThanOrEqual(row.archiveBytes);
      chain.update(b);offset=chunk.nextOffset;
    }
    expect(n).toBe(row.archiveBytes);
    expect(chain.digest("hex")).toBe(row.archiveSha256);
  });
}
