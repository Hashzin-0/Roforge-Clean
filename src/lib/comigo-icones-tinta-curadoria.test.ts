import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import batch from "../../assets/curadoria-comigo-icones-tinta-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";
const sha=(data:Buffer)=>createHash("sha256").update(data).digest("hex");

it("conta funções, não variações, paletas ou o atlas inteiro",()=>{
 expect(batch.items).toHaveLength(16);
 expect(new Set(batch.items.map(item=>item.pngSha256)).size).toBe(batch.items.length);
 expect(new Set(batch.items.map(item=>item.source.upstreamZipSha256)).size).toBe(1);
 expect(new Set(batch.items.map(item=>item.source.originalPath)).size).toBe(batch.items.length);
});

for(const item of batch.items)it("entrega somente um PNG RGBA original em tinta e atribuído: "+item.slug,async()=>{
 const entry=await getAssetEntry(item.slug);
 expect(entry).toMatchObject({categories:["icons"],author:"Cosmo Myzrail Gorynych",license:"CC0-1.0",sourceUrl:item.source.sourceUrl,downloadUrl:item.file});
 const res=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+item.slug+"/download"),item.slug);
 expect(res.status).toBe(200);
 const bytes=Buffer.from(await res.arrayBuffer());
 expect(bytes).toHaveLength(item.bytes);
 expect(sha(bytes)).toBe(item.sha256);
 const members=new Map<string,Buffer>();
 for(let at=0;bytes.readUInt32LE(at)===0x04034b50;){
  expect(bytes.readUInt16LE(at+6)&9).toBe(0);
  expect(bytes.readUInt16LE(at+8)).toBe(8);
  const size=bytes.readUInt32LE(at+18);
  const nameLength=bytes.readUInt16LE(at+26);
  const name=bytes.toString("utf8",at+30,at+30+nameLength);
  const start=at+30+nameLength+bytes.readUInt16LE(at+28);
  expect(members.has(name)).toBe(false);
  members.set(name,inflateRawSync(bytes.subarray(start,start+size),{maxOutputLength:40000}));
  at=start+size;
 }
 expect([...members.keys()].sort()).toEqual(["icone.png","LEIA-ME.txt","CREDITOS.txt","LICENSE.txt","PROCEDENCIA.json"].sort());
 const png=members.get("icone.png");
 if(!png) throw Error("PNG ausente");
 expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
 expect([png.readUInt32BE(16),png.readUInt32BE(20),png[25]]).toEqual([...item.source.originalSize,6]);
 expect(sha(png)).toBe(item.pngSha256);
 expect(JSON.parse(members.get("PROCEDENCIA.json")!.toString())).toEqual(item.source);
 expect(members.get("CREDITOS.txt")?.toString()).toContain("Cosmo Myzrail Gorynych");
 expect(sha(await readFile("public"+item.preview))).toBe(item.previewSha256);
});
