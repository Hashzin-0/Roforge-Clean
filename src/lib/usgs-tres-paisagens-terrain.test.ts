import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {NextRequest} from "next/server";
import {expect,it} from "vitest";
import manifest from "../../assets/curadoria-usgs-tres-paisagens-terrain-20261222.json";
import {getAssetEntry} from "./resource-catalog";
import {assetDownload} from "./server/catalog-domain-api";
const hash=(x:Buffer)=>createHash("sha256").update(x).digest("hex");

it.each(manifest.assets)("serve o relevo 3DEP com o recorte original por slug: $slug",async(entry)=>{
 const item=await getAssetEntry(entry.slug);
 expect(item).toMatchObject({categories:["maps"],license:entry.source.license,author:entry.source.author,sourceUrl:entry.source.exportUrl,downloadUrl:entry.file});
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
 expect([...files.keys()].sort()).toEqual(["LEIA-ME.txt","DIREITOS.txt","PROCEDENCIA.json","heightmap.png","elevacao-3dep.tif"].sort());
 const png=files.get("heightmap.png");
 if(!png)throw Error("heightmap ausente");
 expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
 expect([png.readUInt32BE(16),png.readUInt32BE(20),png[24],png[25]]).toEqual([...entry.source.size,8,0]);
 expect(hash(png)).toBe(entry.heightmapSha256);
 expect(hash(await readFile("public"+entry.preview))).toBe(entry.previewSha256);
 expect(JSON.parse(files.get("PROCEDENCIA.json")!.toString())).toEqual(entry.source);
 expect(files.get("LEIA-ME.txt")?.toString()).toContain(entry.source.regionStuds.join(" × "));
 const raster=files.get("elevacao-3dep.tif");
 if(!raster)throw Error("GeoTIFF de origem ausente");
 expect(hash(raster)).toBe(entry.source.originalSha256);
 expect(raster).toHaveLength(entry.originalBytes);
 expect(raster.readUInt32LE(0)).toEqual(0x002a4949);
 expect(entry.rasterCorrelation).toBeGreaterThan(.99);
 expect(entry.distinctHeights).toBeGreaterThan(180);
 expect(entry.source.maxQuantizationErrorMeters).toBeLessThan((entry.source.maxMeters-entry.source.minMeters)/510+.0001);
 expect(files.get("DIREITOS.txt")?.toString()).toContain(entry.source.rights[0]);
 expect(manifest.studioTested).toBe(false);
});
it("mantém os três relevos distintos inclusive em relação aos quatro terrenos históricos",()=>{
 expect(manifest.assets).toHaveLength(3);
 expect(manifest.comparisons).toHaveLength(15);
 expect(Math.max(...manifest.comparisons.map(c=>c.maxAbsCorrelation64))).toBeLessThan(.87);
});
