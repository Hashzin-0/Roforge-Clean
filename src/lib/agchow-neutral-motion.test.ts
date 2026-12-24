import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-agchow-robo-plataforma.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha256 = (x: Buffer) => createHash("sha256").update(x).digest("hex");
const item = batch.item;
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


it("conta uma animação de plataforma, mantendo os quatro takes no mesmo rig genérico", async () => {
  const entry = await getAssetEntry(item.slug);
  expect(entry?.categories).toEqual(["animations"]);
  expect(entry?.sourceUrl).toBe(batch.source.modelUrl);
  expect(entry?.license).toBe(batch.source.license);
  expect(entry?.sizeBytes).toBe(item.download.bytes);
  expect(entry?.previewUrl).toBe(item.preview.url);
  expect(item.studioTested).toBe(false);
  expect(Object.keys(item.validation).sort()).toEqual(["Emote1","Emote2","LongJump","WallJump"]);
  for (const v of Object.values(item.validation)) {
    expect(v.bones).toBe(25); expect(v.roots).toEqual(["spine"]);
    expect(v.triangles).toBe(2640); expect(v.meshParts).toBe(1);
    expect(v.badVertices).toBe(0); expect(v.maxWeights).toBe(1); expect(v.textured).toBe(false);
    expect(v.frames).toBeGreaterThanOrEqual(7); expect(v.transitionChecks).toBe(7);
    expect(v.normalizedMotionExcursion).toBeGreaterThan(.02);
    expect(v.maxNormalizedSurfaceError).toBeLessThan(.00001);
  }
});

it("entrega pela API os FBX com um take, sem texturas ou malhas do mascote, e a licença da fonte", async () => {
  const request = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
  const resp = await assetDownload(request, item.slug);
  expect(resp.status).toBe(200);expect(resp.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await resp.arrayBuffer());expect(sha256(zip)).toBe(item.download.sha256);
  const members=unpack(zip);
  expect([...members.keys()].sort()).toEqual(["Emote1.fbx","Emote2.fbx","LEIA-ME.txt","LICENSE.txt","LongJump.fbx","WallJump.fbx"]);
  for (const [name, expected] of Object.entries(item.assets)) {
    const b=members.get(name)!;expect(b.length).toBe(expected.bytes);expect(sha256(b)).toBe(expected.sha256);
    if (name.endsWith(".fbx")) {
      const types=readFbxNodeCounts(b);
      expect(types.get("AnimationStack")).toBe(1);expect(types.get("Geometry")).toBe(1);
      expect(types.get("Deformer")).toBeGreaterThan(1);expect(types.has("Video")).toBe(false);
      expect(b.includes(Buffer.from("GodotPalette"))).toBe(false);
    }
  }
  expect(sha256(members.get("LICENSE.txt")!)).toBe(batch.source.sourceLicense.sha256);
  expect(members.get("LEIA-ME.txt")!.toString("utf8")).toContain(batch.source.modelUrl);
  const preview=await readFile("public"+item.preview.url);expect(sha256(preview)).toBe(item.preview.sha256);
});
