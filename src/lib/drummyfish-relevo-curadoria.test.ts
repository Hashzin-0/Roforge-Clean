import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import manifest from "../../assets/curadoria-drummyfish-relevo-studio-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";
const hash=(x:Buffer)=>createHash("sha256").update(x).digest("hex");

it("entrega um heightmap nativo de terreno 512 × 512 atribuído a Drummyfish",async()=>{
 const item=await getAssetEntry(manifest.slug);
 expect(item).toMatchObject({categories:["maps"],license:"CC0-1.0",author:"Drummyfish",sourceUrl:manifest.source.sourcePage,downloadUrl:manifest.file});
 const r=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+manifest.slug+"/download"),manifest.slug);
 expect(r.status).toBe(200);
 const b=Buffer.from(await r.arrayBuffer());
 expect(b).toHaveLength(manifest.sizeBytes);
 expect(hash(b)).toBe(manifest.zipSha256);
 const files=new Map<string,Buffer>();
 let at=0;
 while(b.readUInt32LE(at)===0x04034b50){
  const nameSize=b.readUInt16LE(at+26);
  const name=b.toString("utf8",at+30,at+30+nameSize);
  const first=at+30+nameSize+b.readUInt16LE(at+28);
  const sized=b.readUInt32LE(at+18);
  expect(b.readUInt16LE(at+6)&9).toBe(0);
  expect(files.has(name)).toBe(false);
  files.set(name,inflateRawSync(b.subarray(first,first+sized),{maxOutputLength:450000}));
  at=first+sized;
 }
 expect([...files.keys()].sort()).toEqual(["LEIA-ME.txt","LICENSE.txt","PROCEDENCIA.json","heightmap.png"].sort());
 const png=files.get("heightmap.png");
 if(!png)throw Error("heightmap ausente");
 expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
 expect([png.readUInt32BE(16),png.readUInt32BE(20),png[24],png[25]]).toEqual([512,512,8,0]);
 expect(hash(png)).toBe(manifest.heightmapSha256);
 expect(hash(await readFile("public"+manifest.preview))).toBe(manifest.previewSha256);
 expect(JSON.parse(files.get("PROCEDENCIA.json")!.toString())).toEqual(manifest.source);
 expect(files.get("LEIA-ME.txt")?.toString()).toContain("2048 × 256 × 2048");
 expect(manifest.studioTested).toBe(false);
});
