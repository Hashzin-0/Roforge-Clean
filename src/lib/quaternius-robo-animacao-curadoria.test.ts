import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-quaternius-robo-animacao-20261222.json";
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

it("conta uma família e valida a geometria fechada, raiz neutra e pesos", async () => {
  expect(batch.items).toHaveLength(1);
  expect(batch.source.publicationYear).toBe(2018);
  expect(batch.source.license).toBe("CC0-1.0");
  expect(batch.studioTested).toBe(false);
  expect(batch.otherEngineDependency).toBe(false);
  const record = await getAssetEntry(item.slug);
  expect(record?.categories).toEqual(["animations"]);
  expect(record?.sizeBytes).toBe(item.download.bytes);
  expect(record?.previewUrl).toBe(item.preview.url);
  expect(record?.license).toBe(item.license);
  expect(record?.sourceUrl).toBe(batch.source.sourceUrl);
  const q = item.validation;
  expect(q.frames).toBe(81);
  expect(q.duration).toBeCloseTo(80 / 24);
  expect(q.posesCompared).toBe(21);
  expect(q.boneCount).toBe(59);
  expect(q.root).toEqual([0, 0, 0]);
  expect(q.maxNormalizedBoundsDeltaSourceToReimport).toBeLessThan(1e-6);
  expect(q.meshes).toHaveLength(14);
  expect(q.meshes.reduce((n, m) => n + m.triangles, 0)).toBe(3388);
  for (const m of q.meshes) {
    expect(m.nonManifold + m.duplicateFaces + m.sameDirection + m.degenerateFaces + m.unweighted + m.rootWeighted).toBe(0);
    expect(m.maxWeights).toBeLessThanOrEqual(4);
    expect(m.weightMaxError).toBeLessThan(1e-4);
    expect(m.shellVolumes.every((v) => v > 0)).toBe(true);
  }
});

it("serve o FBX original adaptado em ZIP com créditos, só um take e sem scripts ou texturas externas", async () => {
  const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
  const res = await assetDownload(req, item.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const z = Buffer.from(await res.arrayBuffer());
  expect(sha256(z)).toBe(item.download.sha256);
  const files = unpack(z);
  expect(Array.from(files.keys()).sort()).toEqual(["LEIA-ME.txt", "LICENSE.txt", item.fbx.file]);
  const fbx = files.get(item.fbx.file)!;
  expect(sha256(fbx)).toBe(item.fbx.sha256);
  expect(sha256(files.get("LICENSE.txt")!)).toBe(batch.source.originalLicense.sha256);
  expect(files.get("LEIA-ME.txt")!.toString("utf8")).toContain(batch.source.sourceUrl);
  const counts = readFbxNodeCounts(fbx);
  expect(counts.get("AnimationStack")).toBe(1);
  expect(counts.get("Geometry")).toBe(14);
  expect(counts.get("Video")).toBeUndefined();
  expect(counts.get("Texture")).toBeUndefined();
  expect(counts.get("Deformer")).toBeGreaterThan(14);
  const preview = await readFile("public" + item.preview.url);
  expect(sha256(preview)).toBe(item.preview.sha256);
  expect(preview.readUInt32BE(0)).toBe(0x89504e47);
});
