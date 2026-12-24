import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-actg-pukeko-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha256 = (x: Buffer) => createHash("sha256").update(x).digest("hex");
const item = batch.items[0]!;

function unpack(z: Buffer) {
  const files = new Map<string, Buffer>();
  let off = 0;
  while (z.readUInt32LE(off) === 0x04034b50) {
    expect(z.readUInt16LE(off + 6)).toBe(0);
    expect(z.readUInt16LE(off + 8)).toBe(8);
    const compressedSize = z.readUInt32LE(off + 18);
    const size = z.readUInt32LE(off + 22);
    const length = z.readUInt16LE(off + 26);
    const start = off + 30 + length + z.readUInt16LE(off + 28);
    const name = z.toString("ascii", off + 30, off + 30 + length);
    expect(name).toMatch(/^[\w.-]+$/);
    expect(files.has(name)).toBe(false);
    const data = inflateRawSync(z.subarray(start, start + compressedSize), { maxOutputLength: size });
    expect(data).toHaveLength(size);
    files.set(name, data);
    off = start + compressedSize;
  }
  expect(z.readUInt32LE(off)).toBe(0x02014b50);
  return files;
}

function readFbxNodeCounts(data: Buffer): Map<string, number> {
  expect(data.toString("ascii", 0, 20)).toBe("Kaydara FBX Binary  ");
  expect(data.readUInt32LE(23)).toBe(7400);
  const nodeCounts = new Map<string, number>();
  function children(begin: number, limit: number, depth: number): void {
    expect(depth).toBeLessThan(30);
    let pos = begin;
    let scanned = 0;
    while (pos + 13 <= limit) {
      expect(++scanned).toBeLessThan(16000);
      const next = data.readUInt32LE(pos);
      if (next === 0) return;
      const propsBytes = data.readUInt32LE(pos + 8);
      const nameBytes = data[pos + 12]!;
      const nameStart = pos + 13;
      const bodyStart = nameStart + nameBytes + propsBytes;
      expect(next).toBeGreaterThanOrEqual(bodyStart);
      expect(next).toBeLessThanOrEqual(limit);
      const name = data.toString("ascii", nameStart, nameStart + nameBytes);
      nodeCounts.set(name, (nodeCounts.get(name) ?? 0) + 1);
      children(bodyStart, next, depth + 1);
      pos = next;
    }
  }
  children(27, data.length, 0);
  return nodeCounts;
}

it("conta o adulto uma vez e registra movimentos distintos sobre o mesmo rig", async () => {
  const rec = await getAssetEntry(item.slug);
  expect(rec?.categories).toEqual(["animations"]);
  expect(rec?.sourceUrl).toBe(batch.source.sourceUrl);
  expect(rec?.license).toBe(batch.source.license.id);
  expect(rec?.sizeBytes).toBe(item.download.bytes);
  expect(rec?.previewUrl).toBe(item.preview.url);
  expect(batch.items).toHaveLength(1);
  expect(batch.studioTested).toBe(false);
  expect(Object.keys(item.validation).sort()).toEqual(["fly","pose","walk"]);
  const clips=Object.values(item.validation);
  expect(clips.reduce((sum,clip)=>sum+clip.poseSamples,0)).toBe(185);
  for(const clip of clips) {
    expect(clip.fps).toBe(24); expect(clip.bones).toBe(16);
    expect(clip.weights).toBe(1); expect(clip.root).toBe("RobloxRoot");
    expect(clip.normalizedSurfaceDistanceOriginalVsReimport).toBeLessThan(0.000001);
    expect(clip.normalizedMotionExcursion).toBeGreaterThan(0.005);
    expect(clip.topology.triangles).toBe(264);
    expect(clip.topology.sourceClosedCuboids).toBe(22);
    expect(clip.textureEmbedded).toBe(true);
  }
});
it("entrega três FBX de um take com pele e atlas, GLB original e licença CC0", async () => {
  const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
  const resp = await assetDownload(req,item.slug);
  expect(resp.status).toBe(200);expect(resp.headers.get("content-type")).toBe("application/zip");
  const bytes=Buffer.from(await resp.arrayBuffer());expect(sha256(bytes)).toBe(item.download.sha256);
  const files=unpack(bytes);
  expect([...files.keys()].sort()).toEqual(["LEIA-ME.txt","LICENSE.txt","pukeko-adulto-origem.glb",...Object.keys(item.fbxs)].sort());
  expect(sha256(files.get("pukeko-adulto-origem.glb")!)).toBe(batch.source.originalGlb.sha256);
  expect(sha256(files.get("LICENSE.txt")!)).toBe(batch.source.license.sha256);
  expect(files.get("LEIA-ME.txt")!.toString("utf8")).toContain(batch.source.sourceUrl);
  for(const [name,expected] of Object.entries(item.fbxs)) {
    const f=files.get(name)!; expect(sha256(f)).toBe(expected.sha256);expect(f.length).toBe(expected.bytes);
    const counts=readFbxNodeCounts(f);
    expect(counts.get("AnimationStack")).toBe(1);
    expect(counts.get("Geometry")).toBe(1);
    expect(counts.get("Deformer")).toBeGreaterThan(1);
    expect(counts.get("Video")).toBeGreaterThan(0);
    expect(counts.get("Content")).toBeGreaterThan(0);
  }
  const prev=await readFile("public"+item.preview.url);expect(sha256(prev)).toBe(item.preview.sha256);
});
