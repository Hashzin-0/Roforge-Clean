import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-grab3d-wyvern-desfiladeiros-20261222.json";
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
    files.set(name,inflateRawSync(zip.subarray(start,start+bytes),{maxOutputLength:3000000}));
    cursor=start+bytes;
  }
  return files;
}

it("entrega o único dragão adulto com créditos e bytes verificados pela rota do catálogo", async () => {
  const entry = await getAssetEntry(record.slug);
  expect(entry?.categories).toEqual(["3d"]);
  expect(entry?.license).toBe("CC0-1.0");
  expect(entry?.author).toBe("Grab3D");
  expect(entry?.sourceUrl).toBe(record.sourceUrl);
  expect(entry?.downloadUrl).toBe(record.file);
  const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + record.slug + "/download"), record.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await response.arrayBuffer());
  expect(zip).toHaveLength(record.bytes);
  expect(sha(zip)).toBe(record.sha256);
  const files = unpack(zip);
  expect([...files.keys()].sort()).toEqual(Object.keys(record.membersSha256).sort());
  for (const [name, hash] of Object.entries(record.membersSha256)) expect(sha(files.get(name)!)).toBe(hash);
  expect(JSON.parse(files.get("manifesto.json")!.toString())).toEqual(record.source);
  expect(files.get("CREDITOS.txt")?.toString()).toContain(record.sourceUrl);
  expect(files.get("LEIA-ME.md")?.toString()).toContain("Meshy");
  expect(files.get("LICENSE.txt")?.toString()).toContain("CC0 1.0 Universal");
  const preview=await readFile("public" + record.preview);
  expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
  expect(sha(preview)).toBe(record.previewSha256);
});

type Asset = {
  meshes: { primitives: { indices: number; mode?: number }[] }[];
  accessors: { count: number }[];
  buffers: { uri?: string; byteLength: number }[];
  images: { uri?: string; mimeType: string; bufferView: number }[];
  bufferViews: { byteOffset?: number; byteLength: number }[];
  animations?: unknown[];
  skins?: unknown[];
  extensionsRequired?: unknown[];
};

it("preserva GLB estático, autocontido e com dois mapas originais reprojetados", async () => {
  const zip = await readFile("public" + record.file);
  const glb = unpack(zip).get("modelo.glb")!;
  expect(glb.toString("ascii", 0, 4)).toBe("glTF");
  expect(glb.readUInt32LE(4)).toBe(2);
  expect(glb.readUInt32LE(8)).toBe(glb.length);
  expect(sha(glb)).toBe(record.source.glbSha256);
  const jsonEnd = 20 + glb.readUInt32LE(12);
  expect(glb.toString("ascii", 16, 20)).toBe("JSON");
  expect(glb.toString("ascii", jsonEnd + 4, jsonEnd + 8)).toBe("BIN\u0000");
  const meta = JSON.parse(glb.subarray(20, jsonEnd).toString()) as Asset;
  const bin = glb.subarray(jsonEnd + 8);
  expect(meta.meshes).toHaveLength(1);
  expect(meta.meshes[0].primitives).toHaveLength(1);
  expect(meta.accessors[meta.meshes[0].primitives[0].indices].count / 3).toBe(17600);
  expect(meta.buffers).toHaveLength(1);
  expect(meta.buffers[0].uri).toBeUndefined();
  expect(meta.animations).toBeUndefined();
  expect(meta.skins).toBeUndefined();
  expect(meta.extensionsRequired).toBeUndefined();
  expect(meta.images).toHaveLength(2);
  for (const [i, image] of meta.images.entries()) {
    expect(image.uri).toBeUndefined();
    expect(image.mimeType).toBe("image/png");
    const v = meta.bufferViews[image.bufferView], start = v.byteOffset ?? 0;
    const imageBytes = bin.subarray(start, start + v.byteLength);
    expect(sha(imageBytes)).toBe(record.source.embeddedMaps[i].sha256);
    expect([imageBytes.readUInt32BE(16), imageBytes.readUInt32BE(20)]).toEqual([1024, 1024]);
  }
  expect(record.source.topology.nonManifold).toBe(0);
  expect(record.source.intersectionOverUnionAtOnePreviewAngle).toBeGreaterThan(0.965);
  expect(record.source.studioImported).toBe(false);
});
