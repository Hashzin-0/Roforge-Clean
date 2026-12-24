import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-roforge-trails-ortogonal-20261222.json";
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

it("entrega um único rastro nativo sem código, textura ou ID externo",async()=>{
  const asset=await getAssetEntry(record.slug);
  expect(asset?.categories).toEqual(["vfx"]);
  expect(asset?.sourceUrl).toBe(record.sourceUrl);
  expect(asset?.license).toBe("CC-BY-4.0");
  const res=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+record.slug+"/download"),record.slug);
  expect(res.status).toBe(200);expect(res.headers.get("content-type")).toBe("application/zip");
  const zip=Buffer.from(await res.arrayBuffer());expect(zip.length).toBe(record.bytes);expect(sha(zip)).toBe(record.sha256);
  const files=unpack(zip);
  expect([...files.keys()].sort()).toEqual(["LICENSE.txt","LEIA-ME.md","manifesto.json","modelo.rbxmx"].sort());
  for(const [n,d] of Object.entries(record.membersSha256))expect(sha(files.get(n)!)).toBe(d);
  expect(sha(await readFile("public"+record.preview))).toBe(record.previewSha256);
  const xml=files.get("modelo.rbxmx")!.toString("utf8");
  const types=[...xml.matchAll(/<Item class="([^"]+)"/g)].map(m=>m[1]);
  expect(types).toHaveLength(8);
  expect(types.filter(c=>c==="Trail")).toHaveLength(2);
  expect(types.filter(c=>c==="Attachment")).toHaveLength(4);
  expect(new Set(types)).toEqual(new Set(["Model","Part","Attachment","Trail"]));
  expect(xml).not.toMatch(/(?:Script|RemoteEvent|rbxasset|https?:|<!DOCTYPE|<!ENTITY|Texture)/);
  const links=[...xml.matchAll(/<Ref name="Attachment[01]">(RBX[2-5])<\/Ref>/g)].map(m=>m[1]);
  expect(links).toEqual(["RBX2","RBX3","RBX4","RBX5"]);
  expect([...xml.matchAll(/<bool name="FaceCamera">false<\/bool>/g)]).toHaveLength(2);
  const coords = new Map([...xml.matchAll(/<Item class="Attachment" referent="(RBX[2-5])">[\s\S]*?<X>([\d.-]+)<\/X>\s*<Y>([\d.-]+)<\/Y>\s*<Z>([\d.-]+)<\/Z>/g)].map(m=>[m[1],m.slice(2,5).map(Number)]));
  expect(coords.size).toBe(4);
  const vector=(a:string,b:string)=>coords.get(b)!.map((x,i)=>x-coords.get(a)![i]!);
  const v=vector("RBX2","RBX3"), w=vector("RBX4","RBX5");
  expect(v).toEqual([1.7,0,0]);expect(w).toEqual([0,1.5,0]);expect(v.reduce((t,x,i)=>t+x*w[i]!,0)).toBe(0);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("mantém o ativo ligado à nota do Doom sem alegar execução no Studio",async()=>{
  const p="24 Catalogo/Trails - Rastro ortogonal nativo.md";
  const body=await readFile("vaults/doom/content/"+p,"utf8");
  const index=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(index.filter(x=>x.path===p)).toEqual([{path:p,size:Buffer.byteLength(body),kind:"text"}]);
  expect(body).toContain("/api/v3.5/assets/"+record.slug+"/download");
  expect(record.prototype.studioTested).toBe(false);
});
