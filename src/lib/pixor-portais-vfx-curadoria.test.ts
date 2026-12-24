import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-pixor-portais-vfx-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
function unzip(bytes:Buffer){
  let o=0;const files=new Map<string,Buffer>();
  while(o+30<=bytes.length&&bytes.readUInt32LE(o)===0x04034b50){
    const method=bytes.readUInt16LE(o+8),size=bytes.readUInt32LE(o+18);
    const len=bytes.readUInt16LE(o+26),extra=bytes.readUInt16LE(o+28);
    const name=bytes.toString("utf8",o+30,o+30+len);
    const begin=o+30+len+extra,end=begin+size;
    expect(end).toBeLessThanOrEqual(bytes.length);
    expect(files.has(name)).toBe(false);
    expect(method).toBe(8);
    files.set(name,inflateRawSync(bytes.subarray(begin,end),{maxOutputLength:100_000}));
    o=end;
  }
  return files;
}
it("oferece uma entrada monumental e uma fenda compacta sem contar ângulos ou paletas",()=>{
  expect(batch.conceptualAssets).toBe(2);
  expect(batch.verifiedInStudio).toBe(false);
  expect(batch.items.map(i=>i.clip.count)).toEqual([12,8]);
  expect(batch.items.map(i=>i.clip.totalDurationMs)).toEqual([1000,667]);
  for (const i of batch.items){
    expect(i.provenance.license).toBe("CC0-1.0");
    expect(i.provenance.archiveSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(i.clip.ImageRectSize).toEqual([i.clip.cellWidth,i.clip.cellHeight]);
    expect(new Set(i.clip.frames.map(f=>f.rgbaSha256)).size).toBe(i.clip.count);
    for (const [j,f] of i.clip.frames.entries()){
      expect(f.index).toBe(j);
      expect(f.x).toBe(j%4*i.clip.cellWidth);
      expect(f.y).toBe(Math.floor(j/4)*i.clip.cellHeight);
      expect(f.x+i.clip.cellWidth).toBeLessThanOrEqual(i.clip.atlasWidth);
      expect(f.y+i.clip.cellHeight).toBeLessThanOrEqual(i.clip.atlasHeight);
      expect(f.durationMs).toBeGreaterThanOrEqual(83);
    }
  }
});
for (const item of batch.items) {
  it("serve os membros verificados do ZIP de "+item.slug,async()=>{
    expect(await getAssetEntry(item.slug)).toMatchObject({author:item.provenance.author,categories:["vfx","animations"],sourceUrl:item.provenance.page,license:"CC0-1.0",sizeBytes:item.bytes,previewUrl:item.preview,downloadUrl:item.download});
    const response=await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/"+item.slug+"/download"),item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const raw=Buffer.from(await response.arrayBuffer());
    expect(sha(raw)).toBe(item.sha256);
    const files=unzip(raw);
    expect([...files.keys()].sort()).toEqual(Object.keys(item.members).sort());
    for(const [name,hash] of Object.entries(item.members)){
      const bytes=files.get(name);
      if(!bytes)throw Error("Membro ausente");
      expect(sha(bytes)).toBe(hash);
    }
    const png=files.get("portal-atlas.png");
    if(!png)throw Error("Atlas ausente");
    expect(png.subarray(0,8).toString("hex")).toBe("89504e470d0a1a0a");
    expect([png.readUInt32BE(16),png.readUInt32BE(20),png[24],png[25]]).toEqual([item.clip.atlasWidth,item.clip.atlasHeight,8,6]);
    expect(JSON.parse(files.get("quadros.json")?.toString("utf8") ?? "null")).toEqual(item.clip);
    const preview=await readFile("public"+item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
  });
}
