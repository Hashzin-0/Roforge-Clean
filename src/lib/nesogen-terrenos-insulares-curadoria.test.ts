import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import manifest from "../../assets/curadoria-nesogen-terrenos-insulares-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";
const hash=(x:Buffer)=>createHash("sha256").update(x).digest("hex");

it.each(manifest.assets)("serve o terreno nativo de Nesogen por slug: $slug",async(entry)=>{
 const item=await getAssetEntry(entry.slug);
 expect(item).toMatchObject({categories:["maps"],license:"CC BY 4.0",author:"Nesogen",sourceUrl:entry.source.sourcePage,downloadUrl:entry.file});
 const r=await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/"+entry.slug+"/download"),entry.slug);
 expect(r.status).toBe(200);
 const b=Buffer.from(await r.arrayBuffer());
 expect(b).toHaveLength(entry.sizeBytes);
 expect(hash(b)).toBe(entry.zipSha256);
 const files=new Map<string,Buffer>();
 let at=0;
 while(b.readUInt32LE(at)===0x04034b50){
  const nameSize=b.readUInt16LE(at+26);
  const name=b.toString("utf8",at+30,at+30+nameSize);
  const first=at+30+nameSize+b.readUInt16LE(at+28);
  const sized=b.readUInt32LE(at+18);
  expect(b.readUInt16LE(at+6)&9).toBe(0);
  expect(files.has(name)).toBe(false);
  files.set(name,inflateRawSync(b.subarray(first,first+sized),{maxOutputLength:2000000}));
  at=first+sized;
 }
 expect([...files.keys()].sort()).toEqual(["LEIA-ME.txt","LICENSE.txt","PROCEDENCIA.json","heightmap.png"].sort());
 const png=files.get("heightmap.png");
 if(!png)throw Error("heightmap ausente");
 expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
 expect([png.readUInt32BE(16),png.readUInt32BE(20),png[24],png[25]]).toEqual([entry.width,entry.height,8,0]);
 expect(hash(png)).toBe(entry.heightmapSha256);
 expect(hash(await readFile("public"+entry.preview))).toBe(entry.previewSha256);
 expect(JSON.parse(files.get("PROCEDENCIA.json")!.toString())).toEqual(entry.source);
 expect(files.get("LEIA-ME.txt")?.toString()).toContain(entry.source.suggestedRegionStuds.join(" × "));
 expect(hash(png)).not.toBe(entry.source.memberSha256);
 expect(files.get("LEIA-ME.txt")?.toString()).toContain(entry.source.credit);
 expect(files.get("LICENSE.txt")?.toString()).toContain("Attribution 4.0 International");
 expect(entry.correlationToBilinear).toBeGreaterThan(.99);
 expect(entry.shoreClassificationAgreement).toBeGreaterThan(.96);
 expect(manifest.studioTested).toBe(false);
});
